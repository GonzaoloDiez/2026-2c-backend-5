import { PerfilService } from '../../src/services/PerfilService.js'
import { Proyecto } from '../../src/domains/Proyecto.js'
import { Perfil } from '../../src/domains/Perfil.js'
import { Habilidad } from '../../src/domains/Habilidad.js'
import { Compromiso } from '../../src/domains/Compromiso.js'
import { DomainError } from '../../src/errors/DomainError.js'
import { BadRequestError, NotFoundError } from '../../src/errors/AppError.js'
import { jest, describe, test, expect, beforeEach } from '@jest/globals'
import fs from 'fs'

const proyectosSeed = JSON.parse(
  fs.readFileSync(new URL('../../src/repositories/seeds/proyectos.json', import.meta.url), 'utf8')
)

const ID_PROYECTO = '6ad8225da2a9578fa099d1aa'
const ID_INEXISTENTE = '6ad8225da2a9578fa099d1ff'
const ID_FURGONETA = '6ad8225da2a9578fa099d1cf'

let habilidades
let proyectoRepositoryMock
let colaboradorServiceMock
let service
let proyecto
let ultimoId

const datosPerfil = () => ({
  descripcion: 'Backend de la API',
  habilidadesRequeridasCodigo: ['node_js_backend'],
  habilidadesOpcionalesCodigo: ['base_de_datos_sql'],
  tipoCompromiso: { cantidad: 40, tipo: 'HORAS_TOTALES' },
  modalidadesColaboracion: ['GRATUITA', 'INCENTIVO']
})

beforeEach(() => {
  habilidades = Object.fromEntries(
    [
      new Habilidad({ titulo: 'Desarrollo Web React', descripcion: 'React' }),
      new Habilidad({ titulo: 'Node.js Backend', descripcion: 'Node' }),
      new Habilidad({ titulo: 'Base de Datos SQL', descripcion: 'SQL' })
    ].map((h) => [h.codigo, h])
  )

  const frontend = new Perfil({
    descripcion: 'Frontend del sitio',
    habilidadesRequeridas: [habilidades.desarrollo_web_react],
    tipoCompromiso: new Compromiso(10, 'HORAS_SEMANALES'),
    modalidadesColaboracion: ['GRATUITA']
  })
  frontend.id = 'perfil-1'
  proyecto = new Proyecto('Sitio institucional', 'Pagina web', ID_FURGONETA, [frontend])
  proyecto.id = ID_PROYECTO

  // Simula a Mongo: al guardar, cada perfil nuevo recibe su id.
  ultimoId = 1
  proyectoRepositoryMock = {
    findAll: jest.fn().mockResolvedValue([proyecto]),
    findById: jest
      .fn()
      .mockImplementation((id) => Promise.resolve(id === ID_PROYECTO ? proyecto : null)),
    save: jest.fn().mockImplementation((p) => {
      p.perfiles.forEach((perfil) => {
        perfil.id ??= `perfil-${++ultimoId}`
      })
      return Promise.resolve(p)
    })
  }

  // Resuelve códigos de habilidad como ColaboradorService: 400 si alguno no existe.
  colaboradorServiceMock = {
    resolverHabilidades: jest.fn().mockImplementation((codigos = []) => {
      const faltante = codigos.find((c) => !habilidades[c])
      return faltante
        ? Promise.reject(new BadRequestError(`No existe una habilidad con el código '${faltante}'.`))
        : Promise.resolve(codigos.map((c) => habilidades[c]))
    })
  }

  service = new PerfilService(proyectoRepositoryMock, colaboradorServiceMock)
})

describe('PerfilService - lecturas', () => {
  test('findAll devuelve los perfiles del proyecto como DTO', () => {
    return service.findAll(ID_PROYECTO).then((perfiles) => {
      expect(perfiles).toEqual([
        {
          id: 'perfil-1',
          descripcion: 'Frontend del sitio',
          habilidadesRequeridas: [
            { codigo: 'desarrollo_web_react', titulo: 'Desarrollo Web React' }
          ],
          habilidadesOpcionales: [],
          tipoCompromiso: { cantidad: 10, tipo: 'HORAS_SEMANALES' },
          modalidadesColaboracion: ['GRATUITA']
        }
      ])
    })
  })

  test('findAll lanza NotFoundError si el proyecto no existe', () => {
    return expect(service.findAll(ID_INEXISTENTE)).rejects.toThrow(NotFoundError)
  })

  test('findById devuelve el perfil pedido', () => {
    return service.findById(ID_PROYECTO, 'perfil-1').then((perfil) => {
      expect(perfil.descripcion).toBe('Frontend del sitio')
    })
  })

  test('findById lanza NotFoundError si el perfil no existe', () => {
    return expect(service.findById(ID_PROYECTO, 'no-existe')).rejects.toThrow(NotFoundError)
  })
})

describe('PerfilService - create', () => {
  test('agrega el perfil al proyecto, lo guarda y devuelve el DTO con su id', () => {
    return service.create(ID_PROYECTO, datosPerfil()).then((perfil) => {
      expect(proyectoRepositoryMock.save).toHaveBeenCalledWith(proyecto)
      expect(proyecto.perfiles).toHaveLength(2)
      expect(perfil).toEqual({
        id: 'perfil-2',
        descripcion: 'Backend de la API',
        habilidadesRequeridas: [{ codigo: 'node_js_backend', titulo: 'Node.js Backend' }],
        habilidadesOpcionales: [{ codigo: 'base_de_datos_sql', titulo: 'Base de Datos SQL' }],
        tipoCompromiso: { cantidad: 40, tipo: 'HORAS_TOTALES' },
        modalidadesColaboracion: ['GRATUITA', 'INCENTIVO']
      })
    })
  })

  test('lanza BadRequestError y no guarda si una habilidad no existe', () => {
    const datos = { ...datosPerfil(), habilidadesRequeridasCodigo: ['no_existe'] }

    return expect(service.create(ID_PROYECTO, datos))
      .rejects.toThrow(BadRequestError)
      .then(() => {
        expect(proyectoRepositoryMock.save).not.toHaveBeenCalled()
      })
  })

  test('lanza BadRequestError si el compromiso es inválido', () => {
    const datos = { ...datosPerfil(), tipoCompromiso: { cantidad: 10, tipo: 'XX' } }

    return expect(service.create(ID_PROYECTO, datos)).rejects.toThrow(BadRequestError)
  })

  test('lanza DomainError si el perfil rompe una regla del dominio', () => {
    const datos = { ...datosPerfil(), modalidadesColaboracion: [] }

    return expect(service.create(ID_PROYECTO, datos)).rejects.toThrow(DomainError)
  })

  test('no permite agregar perfiles a un proyecto finalizado', () => {
    proyecto.finalizar()

    return expect(service.create(ID_PROYECTO, datosPerfil()))
      .rejects.toThrow(BadRequestError)
      .then(() => {
        expect(proyectoRepositoryMock.save).not.toHaveBeenCalled()
      })
  })

  test('lanza NotFoundError si el proyecto no existe', () => {
    return expect(service.create(ID_INEXISTENTE, datosPerfil())).rejects.toThrow(NotFoundError)
  })
})

describe('PerfilService - update y patch', () => {
  test('update reemplaza los datos del perfil y conserva su id', () => {
    return service.update(ID_PROYECTO, 'perfil-1', datosPerfil()).then((perfil) => {
      expect(perfil.id).toBe('perfil-1')
      expect(perfil.descripcion).toBe('Backend de la API')
      expect(proyecto.perfiles).toHaveLength(1)
      expect(proyectoRepositoryMock.save).toHaveBeenCalledWith(proyecto)
    })
  })

  test('update lanza NotFoundError si el perfil no existe', () => {
    return expect(service.update(ID_PROYECTO, 'no-existe', datosPerfil()))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(proyectoRepositoryMock.save).not.toHaveBeenCalled()
      })
  })

  test('patch cambia solo lo indicado y conserva el resto', () => {
    return service
      .patch(ID_PROYECTO, 'perfil-1', { descripcion: 'Frontend renovado' })
      .then((perfil) => {
        expect(perfil.descripcion).toBe('Frontend renovado')
        expect(perfil.habilidadesRequeridas).toEqual([
          { codigo: 'desarrollo_web_react', titulo: 'Desarrollo Web React' }
        ])
        expect(perfil.tipoCompromiso).toEqual({ cantidad: 10, tipo: 'HORAS_SEMANALES' })
        expect(perfil.modalidadesColaboracion).toEqual(['GRATUITA'])
      })
  })
})

describe('PerfilService - delete', () => {
  test('quita el perfil del proyecto y lo guarda', () => {
    return service.delete(ID_PROYECTO, 'perfil-1').then(() => {
      expect(proyecto.perfiles).toEqual([])
      expect(proyectoRepositoryMock.save).toHaveBeenCalledWith(proyecto)
    })
  })

  test('lanza NotFoundError si el perfil no existe', () => {
    return expect(service.delete(ID_PROYECTO, 'no-existe')).rejects.toThrow(NotFoundError)
  })
})

describe('PerfilService - seed', () => {
  test('carga, de a uno, los perfiles de cada proyecto del JSON', () => {
    // Un proyecto guardado (sin perfiles) por cada uno del seed.
    const proyectos = proyectosSeed.map((p, i) => {
      const guardado = new Proyecto(p.titulo, p.descripcion, ID_FURGONETA)
      guardado.id = `proyecto-${i}`
      return guardado
    })
    proyectoRepositoryMock.findAll.mockResolvedValue(proyectos)
    proyectoRepositoryMock.findById.mockImplementation((id) =>
      Promise.resolve(proyectos.find((p) => p.id === id) ?? null)
    )
    // El seed usa las habilidades reales del seed de habilidades.
    JSON.parse(
      fs.readFileSync(new URL('../../src/repositories/seeds/habilidades.json', import.meta.url), 'utf8')
    ).forEach((h) => {
      const habilidad = new Habilidad(h)
      habilidades[habilidad.codigo] = habilidad
    })
    const cantidad = proyectosSeed.reduce((total, p) => total + p.perfiles.length, 0)

    return service.seed().then((perfiles) => {
      expect(perfiles).toHaveLength(cantidad)
      proyectosSeed.forEach((seed, i) => {
        expect(proyectos[i].perfiles.map((p) => p.descripcion)).toEqual(
          seed.perfiles.map((p) => p.descripcion)
        )
      })
    })
  })

  test('si el JSON nombra un proyecto que no existe, falla sin cargar nada', () => {
    proyectoRepositoryMock.findAll.mockResolvedValue([])

    return expect(service.seed())
      .rejects.toThrow('nombra un proyecto que no existe')
      .then(() => {
        expect(proyectoRepositoryMock.save).not.toHaveBeenCalled()
      })
  })
})
