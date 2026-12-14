import { Autenticar } from '../../src/middlewares/Autenticar.js'
import { TokenService } from '../../src/services/TokenService.js'
import { UnauthorizedError } from '../../src/errors/AppError.js'
import { jest, describe, test, expect, beforeEach } from '@jest/globals'

const tokenService = new TokenService({ secret: 'secreto-de-prueba' })
const authService = { me: jest.fn() }
const autenticar = Autenticar(tokenService, authService)

const colaboradora = {
  id: '66f0c0ffee0000000000aaaa',
  rol: 'COLABORADOR',
  colectivoId: null,
  colaboradorId: '66f0c0ffee0000000000dcba'
}

const pedidoCon = (authorization) => ({ headers: authorization ? { authorization } : {} })

let next

beforeEach(() => {
  next = jest.fn()
  authService.me.mockResolvedValue(colaboradora)
})

describe('Autenticar', () => {
  test('con un token válido deja la cuenta en req.usuario y sigue', async () => {
    const req = pedidoCon(`Bearer ${tokenService.firmar(colaboradora)}`)

    await autenticar(req, {}, next)

    expect(req.usuario).toEqual(colaboradora)
    expect(next).toHaveBeenCalledTimes(1)
  })

  test('el esquema Bearer no distingue mayúsculas', async () => {
    const req = pedidoCon(`bearer ${tokenService.firmar(colaboradora)}`)
    await autenticar(req, {}, next)
    expect(req.usuario.id).toBe(colaboradora.id)
  })

  test('rechaza una sesión si cambió la entidad asociada a la cuenta', async () => {
    authService.me.mockResolvedValue({ ...colaboradora, colaboradorId: 'otra' })
    const req = pedidoCon('Bearer ' + tokenService.firmar(colaboradora))
    await expect(autenticar(req, {}, next)).rejects.toThrow(UnauthorizedError)
    expect(next).not.toHaveBeenCalled()
  })

  test.each([
    ['sin header', undefined],
    ['con otro esquema', 'Basic dXNlcjpwYXNz'],
    ['con Bearer vacío', 'Bearer '],
    ['con un token inválido', 'Bearer no-es-un-jwt']
  ])('%s es 401 y no sigue', (_caso, authorization) => {
    expect(() => autenticar(pedidoCon(authorization), {}, next)).toThrow(UnauthorizedError)
    expect(next).not.toHaveBeenCalled()
  })
})
