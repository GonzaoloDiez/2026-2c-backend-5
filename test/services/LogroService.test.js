import { LogroService } from '../../src/services/LogroService.js'
import { Logro } from '../../src/domains/Logro.js'
import { BadRequestError, NotFoundError } from '../../src/errors/AppError.js'
import { jest, describe, test, expect, beforeEach } from '@jest/globals'
import fs from 'fs'

const ID_COLECTIVO = '6ad8225da2a9578fa099d1c1'
const ID_OTRO_COLECTIVO = '6ad8225da2a9578fa099d1c2'
const ID_PROYECTO = '6ad8225da2a9578fa099d1a1'
const ID_LOGRO = '6ad8225da2a9578fa099d1f1'

let logroRepository
let proyectoRepository
let proyecto
let service

const datos = { titulo: 'MVP', porcentajeConcrecion: 30, urlCodigoFuente: 'https://git.example.org/x' }

beforeEach(() => {
  proyecto = {
    id: ID_PROYECTO,
    titulo: 'Mapa de murales',
    colectivo: ID_COLECTIVO,
    finalizado: jest.fn().mockReturnValue(false)
  }
  logroRepository = {
    reset: jest.fn().mockResolvedValue({}),
    findByProyectoId: jest.fn().mockResolvedValue([]),
    findById: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockImplementation((logro) => Promise.resolve({ ...logro, _id: ID_LOGRO }))
  }
  proyectoRepository = {
    findById: jest.fn().mockResolvedValue(proyecto),
    findAll: jest.fn().mockResolvedValue([proyecto])
  }
  service = new LogroService(logroRepository, proyectoRepository)
})

describe('LogroService - carga', () => {
  test('el colectivo dueño carga un logro nuevo en el historial', () => {
    return service.create(ID_COLECTIVO, ID_PROYECTO, datos).then((logro) => {
      expect(logroRepository.create).toHaveBeenCalledWith(expect.any(Logro))
      expect(logro).toEqual(
        expect.objectContaining({ id: ID_LOGRO, proyectoId: ID_PROYECTO, porcentajeConcrecion: 30 })
      )
    })
  })

  test('lanza NotFoundError si el proyecto no es del colectivo', () => {
    return expect(service.create(ID_OTRO_COLECTIVO, ID_PROYECTO, datos))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(logroRepository.create).not.toHaveBeenCalled()
      })
  })

  test('lanza BadRequestError si el proyecto está finalizado', () => {
    proyecto.finalizado.mockReturnValue(true)

    return expect(service.create(ID_COLECTIVO, ID_PROYECTO, datos)).rejects.toThrow(BadRequestError)
  })

  test('el dominio rechaza un porcentaje fuera de 0 a 100', () => {
    return expect(
      service.create(ID_COLECTIVO, ID_PROYECTO, { ...datos, porcentajeConcrecion: 120 })
    ).rejects.toThrow('El porcentaje de concreción debe ser un entero entre 0 y 100')
  })

  test('lanza NotFoundError al listar los logros de un proyecto que no existe', () => {
    proyectoRepository.findById.mockResolvedValue(null)

    return expect(service.findByProyecto(ID_PROYECTO)).rejects.toThrow(NotFoundError)
  })
})

describe('LogroService - seed', () => {
  // El seed lee src/repositories/seeds/logros.json: el test usa el mismo archivo.
  const seed = JSON.parse(
    fs.readFileSync(new URL('../../src/repositories/seeds/logros.json', import.meta.url), 'utf8')
  )

  beforeEach(() => {
    proyectoRepository.findAll.mockResolvedValue(
      [...new Set(seed.map((l) => l.proyecto))].map((titulo) => ({ ...proyecto, titulo }))
    )
  })

  test('borra el historial y carga cada logro con su fecha', () => {
    return service.seed().then((logros) => {
      expect(logroRepository.reset).toHaveBeenCalled()
      expect(logros).toHaveLength(seed.length)
      expect(logros[0].fecha).toEqual(new Date(seed[0].fecha))
    })
  })

  test('no borra nada si el seed nombra un proyecto que no existe', () => {
    proyectoRepository.findAll.mockResolvedValue([])

    return expect(service.seed())
      .rejects.toThrow('El seed de logros nombra un proyecto que no existe')
      .then(() => {
        expect(logroRepository.reset).not.toHaveBeenCalled()
      })
  })
})
