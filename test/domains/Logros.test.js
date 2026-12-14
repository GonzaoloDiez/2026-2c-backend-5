import { beforeEach, describe, expect, jest, test } from '@jest/globals'
import { LogroService } from '../../src/services/LogroService.js'
import { BadRequestError, NotFoundError } from '../../src/errors/AppError.js'
import { DomainError } from '../../src/errors/DomainError.js'

const IDS = {
  colectivo: '507f1f77bcf86cd799439011',
  otroColectivo: '507f1f77bcf86cd799439016',
  proyecto: '507f1f77bcf86cd799439013',
  logro: '507f1f77bcf86cd799439014'
}
const datos = { titulo: 'Primer release', porcentajeConcrecion: 40 }

let proyecto, logroRepository, proyectoRepository, service

beforeEach(() => {
  proyecto = { _id: IDS.proyecto, colectivo: IDS.colectivo, finalizado: jest.fn().mockReturnValue(false) }
  logroRepository = {
    create: jest.fn().mockImplementation((l) => Promise.resolve({ ...l, _id: IDS.logro })),
    findById: jest.fn().mockResolvedValue(null),
    findByProyectoId: jest.fn().mockResolvedValue([]),
    save: jest.fn().mockImplementation((l) => Promise.resolve(l)),
    delete: jest.fn().mockResolvedValue({})
  }
  proyectoRepository = { findById: jest.fn().mockResolvedValue(proyecto) }
  service = new LogroService(logroRepository, proyectoRepository)
})

describe('LogroService', () => {
  test('crea un logro cuando el proyecto pertenece al colectivo', () =>
    service.create(IDS.colectivo, IDS.proyecto, datos).then((logro) => {
      expect(logro.porcentajeConcrecion).toBe(40)
      expect(logroRepository.create).toHaveBeenCalledTimes(1)
    }))

  test('rechaza si el proyecto es de otro colectivo', () =>
    expect(service.create(IDS.otroColectivo, IDS.proyecto, datos)).rejects.toBeInstanceOf(NotFoundError))

  test('rechaza si el proyecto está finalizado', () => {
    proyecto.finalizado.mockReturnValue(true)
    return expect(service.create(IDS.colectivo, IDS.proyecto, datos)).rejects.toBeInstanceOf(BadRequestError)
  })

  test('rechaza un porcentaje fuera de rango', () =>
    expect(
      service.create(IDS.colectivo, IDS.proyecto, { ...datos, porcentajeConcrecion: 150 })
    ).rejects.toBeInstanceOf(DomainError))

  test('404 si el logro no existe', () =>
    expect(service.findById(IDS.proyecto, IDS.logro)).rejects.toBeInstanceOf(NotFoundError))
})
