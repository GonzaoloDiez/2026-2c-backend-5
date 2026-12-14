import express from 'express'
import request from 'supertest'
import { afterEach, beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals'
import { UnauthorizedError } from '../../src/errors/AppError.js'
import { TokenService } from '../../src/services/TokenService.js'
import { NotFoundHandler } from '../../src/middlewares/NotFoundHandler.js'
import { ErrorHandler } from '../../src/middlewares/ErrorHandler.js'
import { Colaboracion } from '../../src/domains/Colaboracion.js'
import { Colaborador } from '../../src/domains/Colaborador.js'
import { Proyecto } from '../../src/domains/Proyecto.js'
import { Perfil } from '../../src/domains/Perfil.js'

const SECRET = 'secreto-de-prueba'

const COLECTIVO_ID = '66f0c0ffee0000000000abcd'
const OTRO_COLECTIVO_ID = '66f0c0ffee0000000000abce'
const COLABORADORA_ID = '66f0c0ffee0000000000dcba'
const OTRA_COLABORADORA_ID = '66f0c0ffee0000000000dcbb'
const PROYECTO_ID = '66f0c0ffee0000000000aaa1'
const PERFIL_ID = '66f0c0ffee0000000000bbb1'
const COLABORACION_ID = '66f0c0ffee0000000000ccc1'

const tokenService = new TokenService({ secret: SECRET })

const sesionColaboradora = { id: 'u-colaboradora', rol: 'COLABORADOR', colaboradorId: COLABORADORA_ID }
const sesionOtraColaboradora = { id: 'u-otra', rol: 'COLABORADOR', colaboradorId: OTRA_COLABORADORA_ID }
const sesionColectivo = { id: 'u-colectivo', rol: 'COLECTIVO', colectivoId: COLECTIVO_ID }
const sesionOtroColectivo = { id: 'u-otro-colectivo', rol: 'COLECTIVO', colectivoId: OTRO_COLECTIVO_ID }

const conSesion = (usuario) => ({ Authorization: `Bearer ${tokenService.firmar(usuario)}` })

const habilidad = (codigo) => ({ _id: `hab-${codigo}`, codigo, titulo: codigo.toUpperCase() })

const crearColaborador = ({ id = COLABORADORA_ID, habilidades = [habilidad('js')] } = {}) => {
  const colaborador = new Colaborador({
    nombreFantasia: 'ana-dev',
    nombre: 'Ana',
    apellido: 'Pérez',
    contacto: { mail: 'ana@mail.com' },
    habilidades
  })
  colaborador.id = id
  return colaborador
}

const crearProyecto = ({ estado, perfil = {} } = {}) => {
  const unPerfil = new Perfil({
    descripcion: 'Desarrollo backend',
    habilidadesRequeridas: [habilidad('js')],
    tipoCompromiso: 'PUNTUAL',
    modalidadesColaboracion: ['REMOTO'],
    ...perfil
  })
  unPerfil.id = PERFIL_ID
  const proyecto = new Proyecto('Huerta comunitaria', 'Una app para la huerta', COLECTIVO_ID, [unPerfil], estado)
  proyecto.id = PROYECTO_ID
  return proyecto
}

const crearColaboracion = ({ estado = 'PENDIENTE', anonima = false, proyecto = crearProyecto() } = {}) => {
  const colaboracion = new Colaboracion(proyecto, crearColaborador(), PERFIL_ID, new Date('2026-11-01T10:00:00Z'), anonima)
  colaboracion.id = COLABORACION_ID
  colaboracion.colectivo = COLECTIVO_ID
  colaboracion.estado = estado
  return colaboracion
}

let app
let repos
let proyecto
let colaborador
let colaboracion

beforeAll(async () => {
  process.env.JWT_SECRET = SECRET
  const { default: router } = await import('../../src/routes/router.js')
  repos = await import('../../src/container.js')

  app = express()
  app.use(express.json())
  app.use(router)
  app.use(NotFoundHandler)
  app.use(ErrorHandler)
})

beforeEach(() => {
  proyecto = crearProyecto()
  colaborador = crearColaborador()
  colaboracion = crearColaboracion({ proyecto })

  const { proyectoRepository, colaboradorRepository, colaboracionRepository, notificacionRepository } = repos

  const cuentas = [sesionColaboradora, sesionOtraColaboradora, sesionColectivo, sesionOtroColectivo]
  jest.spyOn(repos.authService, 'me').mockImplementation(async (id) => {
    const cuenta = cuentas.find((sesion) => sesion.id === id)
    if (!cuenta) throw new UnauthorizedError('Cuenta de prueba inexistente')
    return { colectivoId: null, colaboradorId: null, ...cuenta }
  })
  jest.spyOn(proyectoRepository, 'findById').mockImplementation(async (id) => (id === PROYECTO_ID ? proyecto : null))
  jest.spyOn(colaboradorRepository, 'findById').mockImplementation(async (id) => (id === COLABORADORA_ID ? colaborador : null))
  jest.spyOn(colaboracionRepository, 'findById').mockImplementation(async (id) => (id === COLABORACION_ID ? colaboracion : null))
  jest.spyOn(colaboracionRepository, 'contarAceptadas').mockResolvedValue(0)
  jest.spyOn(colaboracionRepository, 'create').mockImplementation(async (datos) => {
    const guardada = new Colaboracion(datos.proyecto, datos.colaborador, datos.perfilId, datos.fecha, datos.anonima)
    guardada.id = 'colaboracion-nueva'
    guardada.colectivo = datos.colectivo
    guardada.estado = datos.estado
    return guardada
  })
  jest.spyOn(colaboracionRepository, 'save').mockImplementation(async (c) => c)
  jest.spyOn(notificacionRepository, 'createMany').mockImplementation(async (lista) => lista)
})

afterEach(() => {
  jest.restoreAllMocks()
})
const postular = (body = { perfilId: PERFIL_ID }, headers = conSesion(sesionColaboradora), proyectoId = PROYECTO_ID) => {
  return request(app).post(`/proyectos/${proyectoId}/colaboraciones`).set(headers).send(body)
}
describe('POST /proyectos/:proyectoId/colaboraciones (crear postulación)', () => {
  describe('Tests Correctos', () => {
    test('crea la postulación PENDIENTE y responde 201 con Location y el DTO', async () => {
      const res = await postular()

      expect(res.status).toBe(201)
      expect(res.headers.location).toBe('/colaboraciones/colaboracion-nueva')
      expect(res.body).toMatchObject({
        id: 'colaboracion-nueva',
        estado: 'PENDIENTE',
        anonima: false,
        perfilId: PERFIL_ID,
        fechaResolucion: null,
        desanotadaPor: null,
        proyecto: { id: PROYECTO_ID, titulo: 'Huerta comunitaria', colectivoId: COLECTIVO_ID },
        colaborador: { id: COLABORADORA_ID, nombreFantasia: 'ana-dev', nombre: 'Ana', apellido: 'Pérez' }
      })
    })

    test('no expone el contacto de la colaboradora en la respuesta', async () => {
      const res = await postular()

      expect(res.status).toBe(201)
      expect(res.body.colaborador).not.toHaveProperty('contacto')
    })

    test('persiste con el colectivo del proyecto, el perfil y estado PENDIENTE', async () => {
      await postular()

      expect(repos.colaboracionRepository.create).toHaveBeenCalledTimes(1)
      expect(repos.colaboracionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          perfilId: PERFIL_ID,
          colectivo: COLECTIVO_ID,
          estado: 'PENDIENTE',
          anonima: false
        })
      )
    })

    test('si anonima es true, la respuesta no revela quién se postuló', async () => {
      const res = await postular({ perfilId: PERFIL_ID, anonima: true })

      expect(res.status).toBe(201)
      expect(res.body.anonima).toBe(true)
      expect(res.body.colaborador).toBeNull()
    })

    test('le avisa al colectivo dueño del proyecto', async () => {
      await postular()

      expect(repos.notificacionRepository.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          destinatarioTipo: 'COLECTIVO',
          destinatarioId: COLECTIVO_ID,
          titulo: expect.stringContaining('Huerta comunitaria')
        })
      ])
    })

    test('si falla el aviso, la postulación igual se crea', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {})
      repos.notificacionRepository.createMany.mockRejectedValue(new Error('se cayó la base'))

      const res = await postular()

      expect(res.status).toBe(201)
      expect(res.body.estado).toBe('PENDIENTE')
    })
  })

  describe('la identidad sale del token, no del body', () => {
    test('ignora colaboradorId y estado enviados en el body', async () => {
      const res = await postular({
        perfilId: PERFIL_ID,
        colaboradorId: OTRA_COLABORADORA_ID,
        estado: 'ACEPTADA'
      })

      expect(res.status).toBe(201)
      expect(res.body.estado).toBe('PENDIENTE')
      expect(res.body.colaborador.id).toBe(COLABORADORA_ID)
      expect(repos.colaboradorRepository.findById).toHaveBeenCalledWith(COLABORADORA_ID)
      expect(repos.colaboradorRepository.findById).not.toHaveBeenCalledWith(OTRA_COLABORADORA_ID)
    })
  })

  describe('autenticación y autorización', () => {
    test('401 sin token', async () => {
      const res = await postular({ perfilId: PERFIL_ID }, {})

      expect(res.status).toBe(401)
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('401 con un header Authorization que no es Bearer', async () => {
      const res = await postular({ perfilId: PERFIL_ID }, { Authorization: 'Basic abc123' })

      expect(res.status).toBe(401)
    })

    test('401 con un token firmado con otro secreto', async () => {
      const ajeno = new TokenService({ secret: 'otro-secreto' }).firmar(sesionColaboradora)

      const res = await postular({ perfilId: PERFIL_ID }, { Authorization: `Bearer ${ajeno}` })

      expect(res.status).toBe(401)
    })

    test('401 con un token vencido', async () => {
      const vencido = new TokenService({ secret: SECRET, expiresIn: '-10s' }).firmar(sesionColaboradora)

      const res = await postular({ perfilId: PERFIL_ID }, { Authorization: `Bearer ${vencido}` })

      expect(res.status).toBe(401)
    })

    test('403 si la cuenta es un colectivo (solo las colaboradoras se postulan)', async () => {
      const res = await postular({ perfilId: PERFIL_ID }, conSesion(sesionColectivo))

      expect(res.status).toBe(403)
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('401 si el token de colaboradora no trae colaboradorId', async () => {
      const sinEntidad = { id: 'u-sin-entidad', rol: 'COLABORADOR' }

      const res = await postular({ perfilId: PERFIL_ID }, conSesion(sinEntidad))

      expect(res.status).toBe(401)
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })
  })

  describe('validación del body', () => {
    test('400 si falta perfilId', async () => {
      const res = await postular({})

      expect(res.status).toBe(400)
      expect(res.body.status).toBe('fail')
      expect(res.body.details).toEqual(expect.arrayContaining([expect.objectContaining({ path: ['perfilId'] })]))
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('400 si perfilId está vacío', async () => {
      const res = await postular({ perfilId: '' })

      expect(res.status).toBe(400)
    })

    test('400 si anonima no es booleano', async () => {
      const res = await postular({ perfilId: PERFIL_ID, anonima: 'si' })

      expect(res.status).toBe(400)
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('400 si el JSON está mal formado', async () => {
      const res = await request(app)
        .post(`/proyectos/${PROYECTO_ID}/colaboraciones`)
        .set(conSesion(sesionColaboradora))
        .set('Content-Type', 'application/json')
        .send('{"perfilId": ')

      expect(res.status).toBe(400)
    })
  })

  describe('reglas de negocio', () => {
    test('404 si el proyecto no existe', async () => {
      const res = await postular({ perfilId: PERFIL_ID }, conSesion(sesionColaboradora), 'no-existe')

      expect(res.status).toBe(404)
      expect(res.body.message).toContain('no-existe')
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('404 si la colaboradora del token no existe', async () => {
      repos.colaboradorRepository.findById.mockResolvedValue(null)

      const res = await postular()

      expect(res.status).toBe(404)
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('404 si el perfil no pertenece al proyecto', async () => {
      const res = await postular({ perfilId: 'perfil-inexistente' })

      expect(res.status).toBe(404)
      expect(res.body.message).toContain('perfil-inexistente')
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('400 si la colaboradora no tiene las habilidades requeridas del perfil', async () => {
      colaborador.habilidades = [habilidad('python')]

      const res = await postular()

      expect(res.status).toBe(400)
      expect(res.body.message).toMatch(/habilidades requeridas/i)
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('400 si el proyecto ya está finalizado', async () => {
      proyecto.finalizar()

      const res = await postular()

      expect(res.status).toBe(400)
      expect(res.body.message).toMatch(/cerrado/i)
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('400 si la búsqueda del perfil está cerrada', async () => {
      proyecto.perfiles[0].busquedaAbierta = false

      const res = await postular()

      expect(res.status).toBe(400)
      expect(res.body.message).toMatch(/cerrada/i)
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('400 si la fecha de cierre de la búsqueda ya pasó', async () => {
      proyecto.perfiles[0].abiertaHasta = new Date('2020-01-01')

      const res = await postular()

      expect(res.status).toBe(400)
      expect(repos.colaboracionRepository.create).not.toHaveBeenCalled()
    })

    test('409 si ya tiene una postulación vigente para ese perfil (índice único de Mongo)', async () => {
      repos.colaboracionRepository.create.mockRejectedValue(Object.assign(new Error('E11000 duplicate key'), { code: 11000 }))

      const res = await postular()

      expect(res.status).toBe(409)
      expect(res.body.message).toMatch(/postulación vigente/i)
      expect(repos.notificacionRepository.createMany).not.toHaveBeenCalled()
    })

    test('500 con mensaje genérico si el repositorio falla por otra causa', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {})
      repos.colaboracionRepository.create.mockRejectedValue(new Error('conexión perdida'))

      const res = await postular()

      expect(res.status).toBe(500)
      expect(res.body.message).toBe('Error interno del servidor')
      expect(JSON.stringify(res.body)).not.toContain('conexión perdida')
    })
  })
})
const cambiarEstado = (body, headers = conSesion(sesionColectivo), id = COLABORACION_ID) => {
  return request(app).patch(`/colaboraciones/${id}/estado`).set(headers).send(body)
}
describe('PATCH /colaboraciones/:id/estado (aceptar, rechazar, desanotar)', () => {
  describe('aceptar (colectivo)', () => {
    test('pasa de PENDIENTE a ACEPTADA, registra la fecha de resolución y la guarda', async () => {
      const res = await cambiarEstado({ estado: 'ACEPTADA' })

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ id: COLABORACION_ID, estado: 'ACEPTADA', desanotadaPor: null })
      expect(res.body.fechaResolucion).toEqual(expect.any(String))
      expect(repos.colaboracionRepository.save).toHaveBeenCalledTimes(1)
      expect(repos.colaboracionRepository.save.mock.calls[0][0].estado).toBe('ACEPTADA')
    })

    test('al aceptar, el colectivo ve el contacto de la colaboradora', async () => {
      const res = await cambiarEstado({ estado: 'ACEPTADA' })

      expect(res.body.colaborador).toMatchObject({ id: COLABORADORA_ID, contacto: { mail: 'ana@mail.com' } })
    })

    test('el colectivo dueño recibe el contacto al aceptar una postulación anónima', async () => {
      colaboracion = crearColaboracion({ anonima: true, proyecto })

      const res = await cambiarEstado({ estado: 'ACEPTADA' })

      expect(res.status).toBe(200)
      expect(res.body.anonima).toBe(true)
      expect(res.body.colaborador).toMatchObject({ id: COLABORADORA_ID, contacto: { mail: 'ana@mail.com' } })
    })

    test('le avisa a la colaboradora que la aceptaron', async () => {
      await cambiarEstado({ estado: 'ACEPTADA' })

      expect(repos.notificacionRepository.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          destinatarioTipo: 'COLABORADOR',
          destinatarioId: COLABORADORA_ID,
          texto: expect.stringContaining('aceptaron')
        })
      ])
    })

    test('400 si el perfil ya alcanzó su límite de colaboraciones aceptadas', async () => {
      proyecto.perfiles[0].limiteColaboraciones = 2
      repos.colaboracionRepository.contarAceptadas.mockResolvedValue(2)

      const res = await cambiarEstado({ estado: 'ACEPTADA' })

      expect(res.status).toBe(400)
      expect(res.body.message).toMatch(/límite/i)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })

    test('se puede aceptar si todavía queda cupo', async () => {
      proyecto.perfiles[0].limiteColaboraciones = 2
      repos.colaboracionRepository.contarAceptadas.mockResolvedValue(1)

      const res = await cambiarEstado({ estado: 'ACEPTADA' })

      expect(res.status).toBe(200)
      expect(res.body.estado).toBe('ACEPTADA')
    })

    test('400 si el proyecto ya está finalizado', async () => {
      proyecto.finalizar()

      const res = await cambiarEstado({ estado: 'ACEPTADA' })

      expect(res.status).toBe(400)
      expect(res.body.message).toMatch(/cerrado/i)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })
  })

  describe('rechazar (colectivo)', () => {
    test('pasa de PENDIENTE a RECHAZADA', async () => {
      const res = await cambiarEstado({ estado: 'RECHAZADA' })

      expect(res.status).toBe(200)
      expect(res.body.estado).toBe('RECHAZADA')
      expect(res.body.fechaResolucion).toEqual(expect.any(String))
      expect(repos.colaboracionRepository.save).toHaveBeenCalledTimes(1)
    })

    test('al rechazar no se comparte el contacto', async () => {
      const res = await cambiarEstado({ estado: 'RECHAZADA' })

      expect(res.body.colaborador).not.toHaveProperty('contacto')
    })

    test('le avisa a la colaboradora que la rechazaron', async () => {
      await cambiarEstado({ estado: 'RECHAZADA' })

      expect(repos.notificacionRepository.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          destinatarioTipo: 'COLABORADOR',
          destinatarioId: COLABORADORA_ID,
          texto: expect.stringContaining('rechazó')
        })
      ])
    })

    test('no hace falta razón y no se acepta una (solo se indica al desanotar)', async () => {
      const res = await cambiarEstado({ estado: 'RECHAZADA', razon: 'no encajás' })

      expect(res.status).toBe(400)
      expect(res.body.details).toEqual(expect.arrayContaining([expect.objectContaining({ path: ['razon'] })]))
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })
  })

  describe('desanotar (colaboradora)', () => {
    test('se da de baja de una postulación PENDIENTE con una razón', async () => {
      const res = await cambiarEstado({ estado: 'DESANOTADA', razon: 'Ya no tengo tiempo' }, conSesion(sesionColaboradora))

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ estado: 'DESANOTADA', desanotadaPor: 'COLABORADORA' })
      expect(repos.colaboracionRepository.save.mock.calls[0][0]).toMatchObject({
        estado: 'DESANOTADA',
        desanotadaPor: 'COLABORADORA',
        razonDesanotado: 'Ya no tengo tiempo'
      })
    })

    test('se da de baja de una colaboración ACEPTADA', async () => {
      colaboracion = crearColaboracion({ estado: 'ACEPTADA', proyecto })

      const res = await cambiarEstado({ estado: 'DESANOTADA' }, conSesion(sesionColaboradora))

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ estado: 'DESANOTADA', desanotadaPor: 'COLABORADORA' })
    })

    test('la razón es opcional', async () => {
      const res = await cambiarEstado({ estado: 'DESANOTADA' }, conSesion(sesionColaboradora))

      expect(res.status).toBe(200)
      expect(repos.colaboracionRepository.save.mock.calls[0][0].razonDesanotado).toBeNull()
    })

    test('le avisa al colectivo, con la razón', async () => {
      await cambiarEstado({ estado: 'DESANOTADA', razon: 'Ya no tengo tiempo' }, conSesion(sesionColaboradora))

      expect(repos.notificacionRepository.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          destinatarioTipo: 'COLECTIVO',
          destinatarioId: COLECTIVO_ID,
          texto: expect.stringContaining('Ya no tengo tiempo')
        })
      ])
    })

    test('la respuesta a la colaboradora no incluye la razón ni el contacto', async () => {
      colaboracion = crearColaboracion({ estado: 'ACEPTADA', proyecto })

      const res = await cambiarEstado({ estado: 'DESANOTADA', razon: 'Motivos personales' }, conSesion(sesionColaboradora))

      expect(res.body).not.toHaveProperty('razonDesanotado')
      expect(res.body.colaborador).not.toHaveProperty('contacto')
    })

    test('403 si intenta aceptar o rechazar (eso es solo del colectivo)', async () => {
      const aceptar = await cambiarEstado({ estado: 'ACEPTADA' }, conSesion(sesionColaboradora))
      const rechazar = await cambiarEstado({ estado: 'RECHAZADA' }, conSesion(sesionColaboradora))

      expect(aceptar.status).toBe(403)
      expect(rechazar.status).toBe(403)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })

    test('403 si la postulación es de otra colaboradora', async () => {
      const res = await cambiarEstado({ estado: 'DESANOTADA' }, conSesion(sesionOtraColaboradora))

      expect(res.status).toBe(403)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })
  })

  describe('desanotar (colectivo)', () => {
    test('puede desasociar a una colaboradora ya ACEPTADA, y ve la razón', async () => {
      colaboracion = crearColaboracion({ estado: 'ACEPTADA', proyecto })

      const res = await cambiarEstado({ estado: 'DESANOTADA', razon: 'Dejó de responder' })

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        estado: 'DESANOTADA',
        desanotadaPor: 'COLECTIVO',
        razonDesanotado: 'Dejó de responder'
      })
    })

    test('le avisa a la colaboradora que la desasociaron', async () => {
      colaboracion = crearColaboracion({ estado: 'ACEPTADA', proyecto })

      await cambiarEstado({ estado: 'DESANOTADA', razon: 'Dejó de responder' })

      expect(repos.notificacionRepository.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          destinatarioTipo: 'COLABORADOR',
          destinatarioId: COLABORADORA_ID,
          texto: expect.stringContaining('Dejó de responder')
        })
      ])
    })

    test('400 si la postulación está PENDIENTE: el colectivo debe rechazarla, no desanotarla', async () => {
      const res = await cambiarEstado({ estado: 'DESANOTADA' })

      expect(res.status).toBe(400)
      expect(res.body.message).toMatch(/rechazar/i)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })
  })

  describe('transiciones inválidas (las valida el dominio)', () => {
    test.each([
      ['ACEPTADA', 'ACEPTADA', sesionColectivo],
      ['ACEPTADA', 'RECHAZADA', sesionColectivo],
      ['RECHAZADA', 'ACEPTADA', sesionColectivo],
      ['RECHAZADA', 'RECHAZADA', sesionColectivo],
      ['RECHAZADA', 'DESANOTADA', sesionColaboradora],
      ['DESANOTADA', 'ACEPTADA', sesionColectivo],
      ['DESANOTADA', 'DESANOTADA', sesionColaboradora]
    ])('400 al pasar de %s a %s', async (estadoActual, estadoNuevo, sesion) => {
      colaboracion = crearColaboracion({ estado: estadoActual, proyecto })

      const res = await cambiarEstado({ estado: estadoNuevo }, conSesion(sesion))

      expect(res.status).toBe(400)
      expect(res.body.message).toContain(`No se puede pasar de ${estadoActual} a ${estadoNuevo}`)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
      expect(repos.notificacionRepository.createMany).not.toHaveBeenCalled()
    })
  })

  describe('autenticación y autorización', () => {
    test('401 sin token', async () => {
      const res = await cambiarEstado({ estado: 'ACEPTADA' }, {})

      expect(res.status).toBe(401)
      expect(repos.colaboracionRepository.findById).not.toHaveBeenCalled()
    })

    test('401 con token inválido', async () => {
      const res = await cambiarEstado({ estado: 'ACEPTADA' }, { Authorization: 'Bearer token-trucho' })

      expect(res.status).toBe(401)
    })

    test('403 si el colectivo no es el dueño del proyecto', async () => {
      const res = await cambiarEstado({ estado: 'ACEPTADA' }, conSesion(sesionOtroColectivo))

      expect(res.status).toBe(403)
      expect(res.body.message).toMatch(/colectivo del proyecto/i)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })

    test('401 si el token de colectivo no trae colectivoId', async () => {
      const res = await cambiarEstado({ estado: 'ACEPTADA' }, conSesion({ id: 'u-x', rol: 'COLECTIVO' }))

      expect(res.status).toBe(401)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })

    test('el colectivoId enviado en el body no sirve para hacerse pasar por el colectivo dueño', async () => {
      const res = await cambiarEstado({ estado: 'ACEPTADA', colectivoId: COLECTIVO_ID }, conSesion(sesionOtroColectivo))

      expect(res.status).toBe(403)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })

    test('el colaboradorId enviado en el body no sirve para desanotar a otra', async () => {
      const res = await cambiarEstado(
        { estado: 'DESANOTADA', colaboradorId: COLABORADORA_ID },
        conSesion(sesionOtraColaboradora)
      )

      expect(res.status).toBe(403)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })
  })

  describe('validación del body y recurso inexistente', () => {
    test('400 si falta el estado', async () => {
      const res = await cambiarEstado({})

      expect(res.status).toBe(400)
      expect(res.body.details).toEqual(expect.arrayContaining([expect.objectContaining({ path: ['estado'] })]))
    })

    test.each(['PENDIENTE', 'FINALIZADA', 'aceptada', ''])('400 si el estado es "%s"', async (estado) => {
      const res = await cambiarEstado({ estado })

      expect(res.status).toBe(400)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })

    test('400 si la razón está vacía', async () => {
      const res = await cambiarEstado({ estado: 'DESANOTADA', razon: '   ' }, conSesion(sesionColaboradora))

      expect(res.status).toBe(400)
    })

    test('400 si la razón supera los 500 caracteres', async () => {
      const res = await cambiarEstado({ estado: 'DESANOTADA', razon: 'x'.repeat(501) }, conSesion(sesionColaboradora))

      expect(res.status).toBe(400)
    })

    test('404 si la colaboración no existe', async () => {
      const res = await cambiarEstado({ estado: 'ACEPTADA' }, conSesion(sesionColectivo), 'no-existe')

      expect(res.status).toBe(404)
      expect(res.body.message).toMatch(/no encontrada/i)
      expect(repos.colaboracionRepository.save).not.toHaveBeenCalled()
    })
  })

  describe('efectos secundarios', () => {
    test('si falla el aviso, el cambio de estado igual se guarda y responde 200', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {})
      repos.notificacionRepository.createMany.mockRejectedValue(new Error('se cayó la base'))

      const res = await cambiarEstado({ estado: 'ACEPTADA' })

      expect(res.status).toBe(200)
      expect(res.body.estado).toBe('ACEPTADA')
      expect(repos.colaboracionRepository.save).toHaveBeenCalledTimes(1)
    })
  })
})

describe('flujo completo de una postulación', () => {
  test('se postula, el colectivo la acepta y después la colaboradora se da de baja', async () => {
    const creada = await request(app)
      .post(`/proyectos/${PROYECTO_ID}/colaboraciones`)
      .set(conSesion(sesionColaboradora))
      .send({ perfilId: PERFIL_ID })
    expect(creada.status).toBe(201)
    expect(creada.body.estado).toBe('PENDIENTE')

    const guardada = repos.colaboracionRepository.create.mock.results[0].value
    const enBase = await guardada
    enBase.id = COLABORACION_ID
    colaboracion = enBase

    const aceptada = await request(app)
      .patch(`/colaboraciones/${COLABORACION_ID}/estado`)
      .set(conSesion(sesionColectivo))
      .send({ estado: 'ACEPTADA' })
    expect(aceptada.status).toBe(200)
    expect(aceptada.body.estado).toBe('ACEPTADA')
    expect(aceptada.body.colaborador.contacto).toEqual({ mail: 'ana@mail.com' })

    const baja = await request(app)
      .patch(`/colaboraciones/${COLABORACION_ID}/estado`)
      .set(conSesion(sesionColaboradora))
      .send({ estado: 'DESANOTADA', razon: 'Cambié de trabajo' })
    expect(baja.status).toBe(200)
    expect(baja.body).toMatchObject({ estado: 'DESANOTADA', desanotadaPor: 'COLABORADORA' })

    const otraVez = await request(app)
      .patch(`/colaboraciones/${COLABORACION_ID}/estado`)
      .set(conSesion(sesionColectivo))
      .send({ estado: 'ACEPTADA' })
    expect(otraVez.status).toBe(400)
  })
})
