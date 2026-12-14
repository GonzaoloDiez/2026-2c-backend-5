import { beforeEach, describe, expect, jest, test } from '@jest/globals'
import { NotificacionService } from '../../src/services/NotificacionService.js'
import { Notificacion, Destinatario } from '../../src/domains/Notificacion.js'
import { ForbiddenError, NotFoundError } from '../../src/errors/AppError.js'

const PAGINACION = { page: 1, limit: 10 }
const COLECTIVO = '507f1f77bcf86cd799439011'
const COLABORADORA = '507f1f77bcf86cd799439012'
const PROYECTO = '507f1f77bcf86cd799439013'
const POSTULACION = '507f1f77bcf86cd799439014'

let repository
let colaboradorService
let proyectoService
let service

beforeEach(() => {
  repository = {
    createMany: jest.fn().mockImplementation((lista) => Promise.resolve(lista)),
    findByDestinatarioPaginated: jest.fn().mockResolvedValue({ items: [], total: 0 }),
    contarNoLeidas: jest.fn().mockResolvedValue(0),
    findBandejaColectivo: jest.fn().mockResolvedValue({ items: [], total: 0, noLeidas: 0 }),
    findById: jest.fn().mockResolvedValue(null),
    save: jest.fn().mockImplementation((n) => Promise.resolve(n))
  }
  colaboradorService = {
    buscarConHabilidades: jest.fn().mockResolvedValue([]),
    getColaborador: jest.fn().mockResolvedValue(null)
  }
  proyectoService = { getProyecto: jest.fn() }
  service = new NotificacionService(repository, colaboradorService, proyectoService)
})

const creadas = () => repository.createMany.mock.calls.at(-1)[0]
const colaboracion = (cambios = {}) => ({
  _id: POSTULACION,
  proyecto: { _id: PROYECTO, titulo: 'Mapa de murales', colectivo: COLECTIVO },
  colaborador: { _id: COLABORADORA },
  anonima: false,
  estado: 'ACEPTADA',
  razonDesanotado: null,
  ...cambios
})

describe('NotificacionService - eventos', () => {
  test('una postulación nueva avisa al colectivo, con enlace a la gestión del proyecto', () => {
    return service.postulacionNueva(colaboracion({ estado: 'PENDIENTE' })).then((cantidad) => {
      expect(cantidad).toBe(1)
      expect(creadas()[0]).toMatchObject({
        destinatarioTipo: Destinatario.COLECTIVO,
        destinatarioId: COLECTIVO,
        titulo: 'Nueva postulación en «Mapa de murales»',
        enlace: `/panel/proyectos/${PROYECTO}?pestana=postulaciones&postulacion=${POSTULACION}`
      })
    })
  })

  test('el aviso de aceptación abre el perfil al que se postuló la colaboradora', async () => {
    await service.estadoCambiado(colaboracion({ estado: 'ACEPTADA', perfilId: 'f1' }), 'COLECTIVO')
    expect(creadas()[0]).toMatchObject({
      destinatarioTipo: Destinatario.COLABORADOR,
      destinatarioId: COLABORADORA,
      enlace: `/proyectos/${PROYECTO}#perfil-f1`
    })
  })

  test('rechazar o desasociar avisa a la colaboradora; su baja avisa al colectivo', () => {
    return service
      .estadoCambiado(colaboracion({ estado: 'RECHAZADA' }), 'COLECTIVO')
      .then(() => {
        expect(creadas()[0]).toMatchObject({ destinatarioTipo: Destinatario.COLABORADOR, destinatarioId: COLABORADORA })
        expect(creadas()[0].texto).toMatch(/rechazó/)
        return service.estadoCambiado(colaboracion({ estado: 'DESANOTADA', razonDesanotado: 'Sin tiempo' }), 'COLABORADORA')
      })
      .then(() => {
        expect(creadas()[0]).toMatchObject({ destinatarioTipo: Destinatario.COLECTIVO, destinatarioId: COLECTIVO })
        expect(creadas()[0].texto).toBe('Razón: Sin tiempo')
      })
  })

  test('un perfil nuevo avisa a las colaboradoras aptas y devuelve cuántas', () => {
    const perfil = { descripcion: 'Frontend', habilidadesRequeridas: [{ _id: 'h1' }], estaAbierto: () => true }
    proyectoService.getProyecto.mockResolvedValue({ _id: PROYECTO, titulo: 'Mapa', estado: 'VIGENTE', getPerfil: () => perfil })
    colaboradorService.buscarConHabilidades.mockResolvedValue([{ _id: 'c1' }, { _id: 'c2' }])
    return service.perfilNuevo(PROYECTO, 'f1').then((cantidad) => {
      expect(colaboradorService.buscarConHabilidades).toHaveBeenCalledWith({ requeridas: ['h1'] })
      expect(cantidad).toBe(2)
      expect(creadas().map((n) => n.destinatarioId)).toEqual(['c1', 'c2'])
    })
  })

  test('si el aviso falla, no rompe la operación: devuelve 0', () => {
    repository.createMany.mockRejectedValue(new Error('Mongo caído'))
    jest.spyOn(console, 'error').mockImplementation(() => {})
    return expect(service.postulacionNueva(colaboracion())).resolves.toBe(0)
  })

  test('avisa al colectivo solo por candidatas compatibles que aceptan mensajes', async () => {
    const perfil = { descripcion: 'Frontend', habilidadesRequeridas: [{ _id: 'h1' }], estaAbierto: () => true }
    proyectoService.getProyecto.mockResolvedValue({ _id: PROYECTO, titulo: 'Mapa', estado: 'VIGENTE', getPerfil: () => perfil })
    colaboradorService.buscarConHabilidades.mockResolvedValue([
      { _id: COLABORADORA, nombreFantasia: 'Luna', aceptaContacto: true },
      { _id: '507f1f77bcf86cd799439014', nombreFantasia: 'Sol', aceptaContacto: false }
    ])
    expect(await service.perfilNuevo(PROYECTO, 'f1', { colectivoId: COLECTIVO })).toBe(2)
    expect(repository.createMany.mock.calls[0][0]).toHaveLength(1)
    expect(repository.createMany.mock.calls[0][0][0]).toMatchObject({
      destinatarioTipo: Destinatario.COLECTIVO,
      destinatarioId: COLECTIVO,
      referenciaPerfil: { proyectoId: PROYECTO, perfilId: 'f1', descripcion: 'Frontend' },
      referenciaColaboradora: { colaboradorId: COLABORADORA, nombre: 'Luna' }
    })
    repository.createMany.mockClear()
    await service.perfilNuevo(PROYECTO, 'f1', { colectivoId: COLECTIVO, soloColectivo: true })
    expect(repository.createMany).toHaveBeenCalledTimes(1)
    expect(creadas()).toHaveLength(1)
    expect(creadas()[0].destinatarioTipo).toBe(Destinatario.COLECTIVO)
  })

  test('avisa por cada perfil abierto que ahora coincide con las habilidades', async () => {
    const perfil = { id: 'f1', descripcion: 'Frontend', busquedaAbierta: true, habilidadesRequeridas: [{ codigo: 'react' }] }
    const proyectos = [{ id: PROYECTO, titulo: 'Mapa', perfilesQueEncajan: [
      perfil, { ...perfil, id: 'f2', busquedaAbierta: false },
      { ...perfil, id: 'f3', habilidadesRequeridas: [{ codigo: 'git' }] }
    ] }]
    expect(await service.avisarPerfilesCompatibles(COLABORADORA, proyectos, ['git'])).toBe(1)
    expect(service.toDTO(creadas()[0])).toMatchObject({
      enlace: '/proyectos/' + PROYECTO + '#perfil-f1',
      referenciaPerfil: { proyectoId: PROYECTO, proyectoTitulo: 'Mapa', perfilId: 'f1', descripcion: 'Frontend' }
    })
  })

  test('avisa al colectivo de una coincidencia nueva cuando la colaboradora acepta mensajes', async () => {
    const perfil = { id: 'f1', descripcion: 'Frontend', busquedaAbierta: true, habilidadesRequeridas: [{ codigo: 'react' }] }
    const proyectos = [{ id: PROYECTO, titulo: 'Mapa', colectivoId: COLECTIVO, perfilesQueEncajan: [perfil] }]
    colaboradorService.getColaborador.mockResolvedValue({
      _id: COLABORADORA, nombreFantasia: 'Luna', aceptaContacto: true, contacto: { mail: 'luna@example.org' }
    })

    expect(await service.avisarPerfilesCompatibles(COLABORADORA, proyectos, [])).toBe(2)
    expect(creadas()[1]).toMatchObject({
      destinatarioTipo: Destinatario.COLECTIVO,
      destinatarioId: COLECTIVO,
      referenciaColaboradora: { colaboradorId: COLABORADORA, nombre: 'Luna' },
      referenciaPerfil: { proyectoId: PROYECTO, perfilId: 'f1', descripcion: 'Frontend' },
      enlace: `/panel/proyectos/${PROYECTO}?pestana=buscar&perfil=f1`
    })
    expect(creadas()[1].texto).not.toContain('luna@example.org')
  })

  test('sin permiso de contacto, el aviso solo llega a la colaboradora', async () => {
    const perfil = { id: 'f1', descripcion: 'Frontend', busquedaAbierta: true, habilidadesRequeridas: [{ codigo: 'react' }] }
    const proyectos = [{ id: PROYECTO, titulo: 'Mapa', colectivoId: COLECTIVO, perfilesQueEncajan: [perfil] }]
    colaboradorService.getColaborador.mockResolvedValue({ _id: COLABORADORA, aceptaContacto: false })

    expect(await service.avisarPerfilesCompatibles(COLABORADORA, proyectos, [])).toBe(1)
    expect(creadas()[0].destinatarioTipo).toBe(Destinatario.COLABORADOR)
  })

  test('sin coincidencias nuevas evita consultar el permiso y crear avisos', async () => {
    const perfil = { id: 'f1', descripcion: 'Frontend', busquedaAbierta: true, habilidadesRequeridas: [{ codigo: 'react' }] }
    const proyectos = [{ id: PROYECTO, titulo: 'Mapa', colectivoId: COLECTIVO, perfilesQueEncajan: [perfil] }]

    expect(await service.avisarPerfilesCompatibles(COLABORADORA, proyectos, ['react'])).toBe(0)
    expect(colaboradorService.getColaborador).not.toHaveBeenCalled()
    expect(repository.createMany).not.toHaveBeenCalled()
  })
})

describe('NotificacionService - bandeja', () => {
  test('la página de la colaboradora trae el total sin leer', () => {
    repository.contarNoLeidas.mockResolvedValue(2)
    return service.findByDestinatario(Destinatario.COLABORADOR, COLABORADORA, PAGINACION).then((pagina) => {
      expect(repository.findByDestinatarioPaginated).toHaveBeenCalledWith(Destinatario.COLABORADOR, COLABORADORA, PAGINACION)
      expect(pagina.noLeidas).toBe(2)
    })
  })

  test('la página del colectivo usa el total de los avisos visibles', async () => {
    repository.findBandejaColectivo.mockResolvedValue({ items: [], total: 4, noLeidas: 2 })
    const pagina = await service.findByDestinatario(Destinatario.COLECTIVO, COLECTIVO, PAGINACION)
    expect(repository.findBandejaColectivo).toHaveBeenCalledWith(COLECTIVO, PAGINACION)
    expect(pagina).toMatchObject({ total: 4, noLeidas: 2 })
  })

  test('solo su destinatario la marca como leída', () => {
    const notificacion = new Notificacion({ destinatarioTipo: Destinatario.COLABORADOR, destinatarioId: COLABORADORA, titulo: 'Hola' })
    notificacion.save = undefined
    repository.findById.mockResolvedValue(notificacion)
    return expect(service.marcarComoLeida('n1', { rol: 'COLECTIVO', colectivoId: COLECTIVO }))
      .rejects.toThrow(ForbiddenError)
      .then(() => service.marcarComoLeida('n1', { rol: 'COLABORADOR', colaboradorId: COLABORADORA }))
      .then((dto) => expect(dto.leida).toBe(true))
  })

  test('marcar una que no existe da 404', () => {
    return expect(service.marcarComoLeida('n1', { rol: 'COLABORADOR', colaboradorId: COLABORADORA })).rejects.toThrow(NotFoundError)
  })
})
