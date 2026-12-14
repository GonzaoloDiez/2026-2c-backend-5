import { ErrorHandler } from '../../src/middlewares/ErrorHandler.js'
import { ForbiddenError, NotFoundError } from '../../src/errors/AppError.js'
import { DomainError } from '../../src/errors/DomainError.js'
import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals'

let res

beforeEach(() => {
  res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() }
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  jest.restoreAllMocks()
})

const responder = (error) => {
  ErrorHandler(error, {}, res, () => {})
  return { codigo: res.status.mock.calls[0][0], cuerpo: res.json.mock.calls[0][0] }
}

// Así llegan los errores de express.json() (body-parser).
const errorDelBody = (status, type) => Object.assign(new Error('body'), { status, type })

describe('ErrorHandler', () => {
  test('un JSON mal formado es 400 con el formato común', () => {
    const { codigo, cuerpo } = responder(errorDelBody(400, 'entity.parse.failed'))

    expect(codigo).toBe(400)
    expect(cuerpo).toEqual({
      status: 'fail',
      message: 'El cuerpo de la petición no es un JSON válido',
      timestamp: expect.any(String)
    })
  })

  test('un body demasiado grande es 413', () => {
    const { codigo, cuerpo } = responder(errorDelBody(413, 'entity.too.large'))

    expect(codigo).toBe(413)
    expect(cuerpo.status).toBe('fail')
  })

  test('los errores de la aplicación usan su código', () => {
    expect(responder(new NotFoundError('No está')).codigo).toBe(404)
  })

  test('ForbiddenError es 403', () => {
    expect(responder(new ForbiddenError('No es tuyo')).codigo).toBe(403)
  })

  test('las reglas de dominio son 400', () => {
    expect(responder(new DomainError('Regla')).codigo).toBe(400)
  })

  test('un error inesperado es 500 con el mismo formato y sin detalles internos', () => {
    const { codigo, cuerpo } = responder(new TypeError('x is undefined'))

    expect(codigo).toBe(500)
    expect(cuerpo).toEqual({
      status: 'error',
      message: 'Error interno del servidor',
      timestamp: expect.any(String)
    })
  })
})
