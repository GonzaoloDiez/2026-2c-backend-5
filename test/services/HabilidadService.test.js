import { jest, describe, test, expect, beforeEach } from '@jest/globals'
import { HabilidadService } from '../../src/services/HabilidadService.js'
import { Habilidad } from '../../src/domains/Habilidad.js'
import {
  BadRequestError,
  ConflictError,
  NotFoundError
} from '../../src/errors/AppError.js'
import { DomainError } from '../../src/errors/DomainError.js'
import fs from 'fs'

// El seed lee src/repositories/seeds/habilidades.json: el test usa el mismo archivo para saber qué esperar.
const habilidadesSeed = JSON.parse(
  fs.readFileSync(new URL('../../src/repositories/seeds/habilidades.json', import.meta.url), 'utf8')
)

// Error que devuelve Mongo cuando se viola el índice unique de `codigo`.
const errorClaveDuplicada = () =>
  Object.assign(new Error('E11000 duplicate key error'), { code: 11000 })

let habilidadRepositoryMock
let service
let js
let python

beforeEach(() => {
  js = new Habilidad({
    titulo: 'JavaScript',
    descripcion: 'Lenguaje de programación'
  })
  python = new Habilidad({ titulo: 'Python', descripcion: 'Otro lenguaje' })

  // El repositorio trabaja con Mongo: todos sus métodos devuelven promesas.
  habilidadRepositoryMock = {
    reset: jest.fn().mockResolvedValue({ deletedCount: 0 }),
    findAll: jest.fn().mockResolvedValue([js, python]),
    findByCodigo: jest.fn().mockImplementation((codigo) => {
      if (codigo === 'javascript') return Promise.resolve(js)
      if (codigo === 'python') return Promise.resolve(python)
      return Promise.resolve(null)
    }),
    create: jest.fn().mockImplementation((h) => Promise.resolve(h)),
    save: jest.fn().mockImplementation((h) => Promise.resolve(h)),
    delete: jest
      .fn()
      .mockImplementation((codigo) =>
        Promise.resolve(codigo === 'javascript' ? js : null)
      )
  }

  service = new HabilidadService(habilidadRepositoryMock)
})

describe('HabilidadService - consultas', () => {
  test('findAll devuelve las habilidades como DTO', () => {
    return service.findAll().then((habilidades) => {
      expect(habilidades).toEqual([
        {
          codigo: 'javascript',
          titulo: 'JavaScript',
          descripcion: 'Lenguaje de programación'
        },
        { codigo: 'python', titulo: 'Python', descripcion: 'Otro lenguaje' }
      ])
    })
  })

  test('findByCodigo devuelve la habilidad si existe', () => {
    return service.findByCodigo('javascript').then((habilidad) => {
      expect(habilidad.titulo).toBe('JavaScript')
    })
  })

  test('findByCodigo lanza NotFoundError si no existe', () => {
    return expect(service.findByCodigo('no_existe')).rejects.toThrow(
      NotFoundError
    )
  })
})

describe('HabilidadService - create', () => {
  test('crea la habilidad con el código derivado del título', () => {
    return service
      .create('Diseño UX/UI', 'Interfaces y experiencia de usuario')
      .then((habilidad) => {
        expect(habilidadRepositoryMock.create).toHaveBeenCalledWith(
          expect.any(Habilidad)
        )
        expect(habilidad.codigo).toBe('diseno_ux_ui')
        expect(habilidad.titulo).toBe('Diseño UX/UI')
      })
  })

  test('falla si falta el titulo o la descripcion y no guarda nada', () => {
    expect(() => service.create(undefined, 'desc')).toThrow(DomainError)
    expect(() => service.create('Titulo', '')).toThrow(DomainError)
    expect(habilidadRepositoryMock.create).not.toHaveBeenCalled()
  })

  test('lanza ConflictError si Mongo informa que el codigo ya existe', () => {
    habilidadRepositoryMock.create.mockRejectedValue(errorClaveDuplicada())

    return expect(service.create('JavaScript', 'Otra')).rejects.toThrow(
      'Ya existe una habilidad con el código \'javascript\'.'
    )
  })

  test('el error de codigo duplicado es un ConflictError', () => {
    habilidadRepositoryMock.create.mockRejectedValue(errorClaveDuplicada())

    return expect(service.create('JavaScript', 'Otra')).rejects.toThrow(
      ConflictError
    )
  })
})

describe('HabilidadService - update (PUT)', () => {
  test('reemplaza titulo y descripcion y guarda', () => {
    return service
      .update('javascript', 'JavaScript Moderno', 'ES2025')
      .then((habilidad) => {
        expect(habilidadRepositoryMock.save).toHaveBeenCalledWith(js)
        expect(habilidad).toEqual({
          codigo: 'javascript',
          titulo: 'JavaScript Moderno',
          descripcion: 'ES2025'
        })
      })
  })

  test('lanza NotFoundError si la habilidad no existe', () => {
    return expect(service.update('no_existe', 'T', 'D')).rejects.toThrow(
      NotFoundError
    )
  })

  test('lanza BadRequestError si falta titulo o descripcion', () => {
    return expect(
      service.update('javascript', 'Solo titulo', undefined)
    ).rejects.toThrow(BadRequestError)
  })
})

describe('HabilidadService - patch', () => {
  test('modifica solo el titulo', () => {
    return service.patch('javascript', { titulo: 'JS' }).then((habilidad) => {
      expect(habilidad.titulo).toBe('JS')
      expect(habilidad.descripcion).toBe('Lenguaje de programación')
    })
  })

  test('modifica solo la descripcion', () => {
    return service
      .patch('python', { descripcion: 'Ciencia de datos' })
      .then((habilidad) => {
        expect(habilidad.titulo).toBe('Python')
        expect(habilidad.descripcion).toBe('Ciencia de datos')
      })
  })

  test('lanza NotFoundError si la habilidad no existe', () => {
    return expect(service.patch('no_existe', { titulo: 'X' })).rejects.toThrow(
      NotFoundError
    )
  })

  test('rechaza un titulo vacio y no guarda', () => {
    return expect(service.patch('javascript', { titulo: '   ' }))
      .rejects.toThrow(DomainError)
      .then(() => {
        expect(habilidadRepositoryMock.save).not.toHaveBeenCalled()
      })
  })
})

describe('HabilidadService - delete', () => {
  test('da de baja la habilidad existente', () => {
    return service.delete('javascript').then(() => {
      expect(habilidadRepositoryMock.delete).toHaveBeenCalledWith('javascript')
    })
  })

  test('lanza NotFoundError si no existe', () => {
    return expect(service.delete('no_existe')).rejects.toThrow(NotFoundError)
  })
})

describe('HabilidadService - seed', () => {
  test('resetea y crea las habilidades del JSON', () => {
    return service.seed().then((habilidades) => {
      expect(habilidadRepositoryMock.reset).toHaveBeenCalledTimes(1)
      expect(habilidades.map((h) => h.codigo)).toEqual(
        habilidadesSeed.map((h) => new Habilidad(h).codigo)
      )
    })
  })
})
