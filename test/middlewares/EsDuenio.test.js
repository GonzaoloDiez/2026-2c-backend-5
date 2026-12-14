import { EsDuenio } from '../../src/middlewares/EsDuenio.js'
import { ForbiddenError, UnauthorizedError } from '../../src/errors/AppError.js'
import { jest, describe, test, expect, beforeEach } from '@jest/globals'

const ID_COLECTIVO = '66f0c0ffee0000000000abcd'
const OTRO_COLECTIVO = '66f0c0ffee0000000000ffff'

const cuentaColectivo = { id: 'u1', rol: 'COLECTIVO', colectivoId: ID_COLECTIVO, colaboradorId: null }
const cuentaColaboradora = { id: 'u2', rol: 'COLABORADOR', colectivoId: null, colaboradorId: 'c1' }

let next

beforeEach(() => {
  next = jest.fn()
})

describe('EsDuenio', () => {
  test('deja pasar si el id de la URL es el de la cuenta', () => {
    const req = { usuario: cuentaColectivo, params: { colectivoId: ID_COLECTIVO } }
    EsDuenio('colectivoId')(req, {}, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  test('el parámetro de la URL puede llamarse distinto que el campo del token (/colectivos/:id)', () => {
    const req = { usuario: cuentaColectivo, params: { id: ID_COLECTIVO } }
    EsDuenio('colectivoId', 'id')(req, {}, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  test('el id de otra entidad es 403', () => {
    const req = { usuario: cuentaColectivo, params: { colectivoId: OTRO_COLECTIVO } }
    expect(() => EsDuenio('colectivoId')(req, {}, next)).toThrow(ForbiddenError)
    expect(next).not.toHaveBeenCalled()
  })

  test('una cuenta de otro rol (sin ese campo en el token) es 403', () => {
    const req = { usuario: cuentaColaboradora, params: { colectivoId: ID_COLECTIVO } }
    expect(() => EsDuenio('colectivoId')(req, {}, next)).toThrow(ForbiddenError)
  })

  test('si la URL no tiene el parámetro es 403 (ruta mal armada), no deja pasar', () => {
    const req = { usuario: cuentaColectivo, params: {} }
    expect(() => EsDuenio('colectivoId')(req, {}, next)).toThrow(ForbiddenError)
  })

  test('sin Autenticar antes es 401', () => {
    expect(() => EsDuenio('colectivoId')({ params: { colectivoId: ID_COLECTIVO } }, {}, next)).toThrow(
      UnauthorizedError
    )
  })

  test('deja pasar cuando el id validado del body coincide con el token', () => {
    const req = { usuario: cuentaColectivo, json: { colectivoId: ID_COLECTIVO } }
    EsDuenio('colectivoId', 'colectivoId', 'json')(req, {}, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  test('rechaza cuando el body declara otra cuenta', () => {
    const validar = EsDuenio('colectivoId', 'colectivoId', 'json')
    expect(() => validar({ usuario: cuentaColectivo, json: { colectivoId: OTRO_COLECTIVO } }, {}, next)).toThrow(ForbiddenError)
    expect(next).not.toHaveBeenCalled()
  })

  test('sin id en el body toma el id del JWT', () => {
    const req = { usuario: cuentaColectivo, json: {} }
    EsDuenio('colectivoId', 'colectivoId', 'json')(req, {}, next)
    expect(req.json.colectivoId).toBe(ID_COLECTIVO)
    expect(next).toHaveBeenCalledTimes(1)
  })
})
