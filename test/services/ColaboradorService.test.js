import { ColaboradorService } from '../../src/services/ColaboradorService.js'
import { Colaborador } from '../../src/domains/Colaborador.js'
import { Habilidad } from '../../src/domains/Habilidad.js'
import { Perfil } from '../../src/domains/Perfil.js'
import { BadRequestError, NotFoundError } from '../../src/errors/AppError.js'
import { DomainError } from '../../src/errors/DomainError.js'
import { jest, describe, test, expect, beforeEach } from '@jest/globals'
import fs from 'fs'

// El seed lee src/repositories/seeds/*.json: el test usa los mismos archivos para saber qué esperar.
const leerSeed = (archivo) =>
  JSON.parse(
    fs.readFileSync(new URL(`../../src/repositories/seeds/${archivo}`, import.meta.url), 'utf8')
  )

const ID_DAVE = '6ad8225da2a9578fa099d1aa'
const ID_INEXISTENTE = '6ad8225da2a9578fa099d1ff'

let colaboradorRepositoryMock
let habilidadRepositoryMock
let service
let habilidades
let dave

beforeEach(() => {
  habilidades = {
    javascript: new Habilidad({
      titulo: 'JavaScript',
      descripcion: 'Lenguaje de programación'
    }),
    python: new Habilidad({ titulo: 'Python', descripcion: 'Otro lenguaje' })
  }
  dave = new Colaborador({
    nombre: 'Dave',
    apellido: 'Grohl',
    presentacion: 'Musico',
    habilidades: [habilidades.javascript]
  })
  dave.id = ID_DAVE

  // Los repositorios trabajan con Mongo: todos sus métodos devuelven promesas.
  colaboradorRepositoryMock = {
    reset: jest.fn().mockResolvedValue({ deletedCount: 0 }),
    findAll: jest.fn().mockResolvedValue([dave]),
    findById: jest
      .fn()
      .mockImplementation((id) =>
        Promise.resolve(id === ID_DAVE ? dave : null)
      ),
    create: jest.fn().mockImplementation((c) => {
      c.id = 'nuevo-id'
      return Promise.resolve(c)
    }),
    save: jest.fn().mockImplementation((c) => Promise.resolve(c)),
    update: jest
      .fn()
      .mockImplementation((id, c) =>
        Promise.resolve(id === ID_DAVE ? c : null)
      ),
    delete: jest
      .fn()
      .mockImplementation((id) => Promise.resolve(id === ID_DAVE ? dave : null))
  }

  habilidadRepositoryMock = {
    findByCodigos: jest
      .fn()
      .mockImplementation((codigos) =>
        Promise.resolve(codigos.map((c) => habilidades[c]).filter(Boolean))
      )
  }

  service = new ColaboradorService(
    colaboradorRepositoryMock,
    habilidadRepositoryMock
  )
})

describe('ColaboradorService - consultas', () => {
  test('findAll devuelve los colaboradores como DTO, sin colaboraciones', () => {
    return service.findAll().then((colaboradores) => {
      expect(colaboradores).toEqual([
        {
          id: ID_DAVE,
          nombreFantasia: null,
          urlPerfilGit: null,
          nombre: 'Dave',
          apellido: 'Grohl',
          pronombres: [],
          presentacion: 'Musico',
          aceptaContacto: false,
          habilidades: [{ codigo: 'javascript', titulo: 'JavaScript' }]
        }
      ])
      expect(colaboradores[0]).not.toHaveProperty('colaboraciones')
      // El contacto no se expone: se le escribe por la mensajería.
      expect(colaboradores[0]).not.toHaveProperty('contacto')
    })
  })

  test('findById devuelve el colaborador si existe', () => {
    return service.findById(ID_DAVE).then((colaborador) => {
      expect(colaborador.nombre).toBe('Dave')
    })
  })

  test('findById lanza NotFoundError si no existe', () => {
    return expect(service.findById(ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    )
  })
})

describe('ColaboradorService - create', () => {
  test('crea y guarda un colaborador con sus datos', () => {
    return service
      .create({
        nombreFantasia: 'Pixel',
        pronombres: ['ELLA'],
        contacto: { mail: 'pixel@x.org' }
      })
      .then((colaborador) => {
        expect(colaboradorRepositoryMock.create).toHaveBeenCalledWith(
          expect.any(Colaborador)
        )
        expect(colaborador.id).toBe('nuevo-id')
        expect(colaborador.nombreFantasia).toBe('Pixel')
        // El contacto se guarda pero no se devuelve.
        expect(colaboradorRepositoryMock.create.mock.calls[0][0].contacto).toEqual({
          mail: 'pixel@x.org'
        })
        expect(colaborador).not.toHaveProperty('contacto')
      })
  })

  test('resuelve los codigos de habilidades contra el repositorio de habilidades', () => {
    return service
      .create({ nombreFantasia: 'Pixel', habilidadesCodigo: ['python'] })
      .then((colaborador) => {
        expect(habilidadRepositoryMock.findByCodigos).toHaveBeenCalledWith([
          'python'
        ])
        expect(colaborador.habilidades).toEqual([
          { codigo: 'python', titulo: 'Python' }
        ])
      })
  })

  test('lanza BadRequestError si habilidadesCodigo no es un array', () => {
    return expect(
      service.create({ nombreFantasia: 'Pixel', habilidadesCodigo: 'python' })
    ).rejects.toThrow(BadRequestError)
  })

  test('lanza BadRequestError y no guarda si alguna habilidad no existe', () => {
    return expect(
      service.create({
        nombreFantasia: 'Pixel',
        habilidadesCodigo: ['no_existe']
      })
    )
      .rejects.toThrow('No existe una habilidad con el código \'no_existe\'.')
      .then(() => {
        expect(colaboradorRepositoryMock.create).not.toHaveBeenCalled()
      })
  })

  test('falla con DomainError si no se identifica', () => {
    return expect(service.create({ presentacion: 'Hola' })).rejects.toThrow(
      DomainError
    )
  })

  test('falla si se llama sin datos', () => {
    return expect(service.create()).rejects.toThrow(DomainError)
  })
})

describe('ColaboradorService - update (PUT)', () => {
  test('reemplaza el colaborador con los datos recibidos', () => {
    return service
      .update(ID_DAVE, { nombreFantasia: 'Foo', habilidadesCodigo: ['python'] })
      .then((colaborador) => {
        expect(colaboradorRepositoryMock.update).toHaveBeenCalledWith(
          ID_DAVE,
          expect.any(Colaborador)
        )
        expect(colaborador.nombreFantasia).toBe('Foo')
        expect(colaborador.nombre).toBeNull()
        expect(colaborador.habilidades.map((h) => h.codigo)).toEqual(['python'])
      })
  })

  test('lanza NotFoundError si el colaborador no existe', () => {
    return expect(
      service.update(ID_INEXISTENTE, { nombreFantasia: 'Fantasma' })
    ).rejects.toThrow(NotFoundError)
  })

  test('lanza BadRequestError si una habilidad no existe', () => {
    return expect(
      service.update(ID_DAVE, {
        nombreFantasia: 'Foo',
        habilidadesCodigo: ['no_existe']
      })
    ).rejects.toThrow(BadRequestError)
  })

  test('falla si el reemplazo no tiene datos de identificacion', () => {
    return expect(
      service.update(ID_DAVE, { presentacion: 'Sin identificar' })
    ).rejects.toThrow(DomainError)
  })
})

describe('ColaboradorService - patch', () => {
  test('modifica solo los campos recibidos', () => {
    return service
      .patch(ID_DAVE, { presentacion: 'Baterista' })
      .then((colaborador) => {
        expect(colaboradorRepositoryMock.save).toHaveBeenCalledWith(dave)
        expect(colaborador.presentacion).toBe('Baterista')
        expect(colaborador.nombre).toBe('Dave')
      })
  })

  test('actualiza pronombres cuando son un array', () => {
    return service
      .patch(ID_DAVE, { pronombres: ['EL'] })
      .then((colaborador) => {
        expect(colaborador.pronombres).toEqual(['EL'])
      })
  })

  test('lanza BadRequestError si pronombres no es un array', () => {
    return expect(service.patch(ID_DAVE, { pronombres: 'EL' })).rejects.toThrow(
      BadRequestError
    )
  })

  test('resuelve habilidadesCodigo a habilidades', () => {
    return service
      .patch(ID_DAVE, { habilidadesCodigo: ['python'] })
      .then((colaborador) => {
        expect(colaborador.habilidades).toEqual([
          { codigo: 'python', titulo: 'Python' }
        ])
      })
  })

  test('lanza BadRequestError si una habilidad no existe', () => {
    return expect(
      service.patch(ID_DAVE, { habilidadesCodigo: ['no_existe'] })
    ).rejects.toThrow(BadRequestError)
  })

  test('lanza NotFoundError si el colaborador no existe', () => {
    return expect(
      service.patch(ID_INEXISTENTE, { presentacion: 'x' })
    ).rejects.toThrow(NotFoundError)
  })

  test('no permite dejar al colaborador sin datos de identificacion', () => {
    return expect(service.patch(ID_DAVE, { nombre: null, apellido: null }))
      .rejects.toThrow(DomainError)
      .then(() => {
        expect(colaboradorRepositoryMock.save).not.toHaveBeenCalled()
      })
  })
})

describe('ColaboradorService - delete', () => {
  test('da de baja el colaborador existente', () => {
    return service.delete(ID_DAVE).then(() => {
      expect(colaboradorRepositoryMock.delete).toHaveBeenCalledWith(ID_DAVE)
    })
  })

  test('lanza NotFoundError si no existe', () => {
    return expect(service.delete(ID_INEXISTENTE)).rejects.toThrow(NotFoundError)
  })
})

describe('ColaboradorService - seed', () => {
  test('resetea y crea los colaboradores del JSON', () => {
    // El JSON usa los códigos reales de las habilidades del seed.
    leerSeed('habilidades.json').forEach((h) => {
      const habilidad = new Habilidad(h)
      habilidades[habilidad.codigo] = habilidad
    })

    return service.seed().then((colaboradores) => {
      expect(colaboradorRepositoryMock.reset).toHaveBeenCalledTimes(1)
      expect(colaboradores).toHaveLength(
        leerSeed('colaboradores.json').length
      )
    })
  })
})

describe('ColaboradorService - buscarParaPerfil', () => {
  const ID_COLECTIVO = '6ad8225da2a9578fa099d1c1'
  const ID_PROYECTO = '6ad8225da2a9578fa099d1a1'
  const ID_PERFIL = '6ad8225da2a9578fa099d1e1'
  const YA_COLABORA = '6ad8225da2a9578fa099d1b2'

  let proyecto
  let proyectoRepositoryMock
  let colaboracionRepositoryMock
  let busqueda

  beforeEach(() => {
    proyecto = {
      colectivo: ID_COLECTIVO,
      finalizado: () => false,
      getPerfil: (id) =>
        id === ID_PERFIL
          ? new Perfil({
              descripcion: 'Frontend',
              habilidadesRequeridas: [{ codigo: 'javascript' }],
              habilidadesOpcionales: [{ codigo: 'python' }],
              tipoCompromiso: { cantidad: 10, tipo: 'HORAS_SEMANALES' },
              modalidadesColaboracion: ['GRATUITA']
            })
          : undefined
    }
    proyectoRepositoryMock = {
      findById: jest.fn().mockImplementation((id) => Promise.resolve(id === ID_PROYECTO ? proyecto : null))
    }
    colaboracionRepositoryMock = {
      findColaboradorIdsByProyecto: jest.fn().mockResolvedValue([YA_COLABORA])
    }
    colaboradorRepositoryMock.buscarParaPerfil = jest.fn().mockResolvedValue([
      {
        _id: ID_DAVE,
        nombreFantasia: null,
        nombre: 'Dave',
        apellido: 'Grohl',
        contacto: { mail: 'no-se-muestra@x.org' },
        aceptaContacto: true,
        habilidades: [{ codigo: 'javascript', titulo: 'JavaScript' }]
      }
    ])
    busqueda = new ColaboradorService(
      colaboradorRepositoryMock,
      habilidadRepositoryMock,
      proyectoRepositoryMock,
      colaboracionRepositoryMock
    )
  })

  const consulta = (cambios = {}) => ({
    colectivoId: ID_COLECTIVO,
    proyectoId: ID_PROYECTO,
    perfilId: ID_PERFIL,
    ...cambios
  })

  test('busca por las habilidades del perfil y excluye a quienes ya colaboran', () => {
    return busqueda.buscarParaPerfil(consulta()).then((candidatas) => {
      expect(colaboradorRepositoryMock.buscarParaPerfil).toHaveBeenCalledWith({
        requeridas: ['javascript'],
        excluirIds: [YA_COLABORA]
      })
      expect(candidatas).toHaveLength(1)
      expect(candidatas[0].aceptaContacto).toBe(true)
      expect(candidatas[0].coincidenciasOpcionales).toBe(0)
      expect(candidatas[0]).not.toHaveProperty('contacto')
    })
  })

  test('ordena primero a quienes tienen más habilidades opcionales del perfil', () => {
    colaboradorRepositoryMock.buscarParaPerfil.mockResolvedValue([
      { _id: 'sin-opcionales', nombreFantasia: 'A', habilidades: [{ codigo: 'javascript' }] },
      {
        _id: 'con-python',
        nombreFantasia: 'B',
        habilidades: [{ codigo: 'javascript' }, { codigo: 'python' }]
      }
    ])

    return busqueda.buscarParaPerfil(consulta()).then((candidatas) => {
      expect(candidatas.map((c) => [c.id, c.coincidenciasOpcionales])).toEqual([
        ['con-python', 1],
        ['sin-opcionales', 0]
      ])
    })
  })

  test('lanza NotFoundError si el proyecto no es del colectivo', () => {
    return expect(
      busqueda.buscarParaPerfil(consulta({ colectivoId: ID_INEXISTENTE }))
    ).rejects.toThrow(NotFoundError)
  })

  test('lanza NotFoundError si el perfil no es del proyecto', () => {
    return expect(
      busqueda.buscarParaPerfil(consulta({ perfilId: ID_INEXISTENTE }))
    ).rejects.toThrow(NotFoundError)
  })

  test('lanza BadRequestError si el proyecto está finalizado', () => {
    proyecto.finalizado = () => true

    return expect(busqueda.buscarParaPerfil(consulta())).rejects.toThrow(BadRequestError)
  })
})
