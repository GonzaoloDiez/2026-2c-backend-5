import jwt from 'jsonwebtoken'
import { TokenService } from '../../src/services/TokenService.js'
import { PasswordService } from '../../src/services/PasswordService.js'
import { UnauthorizedError } from '../../src/errors/AppError.js'
import { describe, test, expect } from '@jest/globals'

const SECRETO = 'secreto-de-prueba'

const colectivo = {
  id: '66f0c0ffee0000000000aaaa',
  rol: 'COLECTIVO',
  colectivoId: '66f0c0ffee0000000000abcd',
  colaboradorId: null
}

describe('TokenService', () => {
  const tokens = new TokenService({ secret: SECRETO, expiresIn: '1h' })

  test('lo que se firma se recupera al verificar', () => {
    expect(tokens.verificar(tokens.firmar(colectivo))).toEqual(colectivo)
  })

  test('el payload solo lleva el id de la entidad que corresponde al rol', () => {
    const payload = jwt.decode(tokens.firmar(colectivo))
    expect(payload).toMatchObject({ sub: colectivo.id, rol: 'COLECTIVO', colectivoId: colectivo.colectivoId })
    expect(payload).not.toHaveProperty('colaboradorId')
    expect(payload.exp - payload.iat).toBe(3600)
  })

  test('un token firmado con otro secreto es 401', () => {
    const ajeno = new TokenService({ secret: 'otro-secreto' }).firmar(colectivo)
    expect(() => tokens.verificar(ajeno)).toThrow(UnauthorizedError)
  })

  test('un token mal formado es 401', () => {
    expect(() => tokens.verificar('no-es-un-jwt')).toThrow('El token de acceso no es válido')
  })

  test('un token con un rol fuera de los permitidos es 401', () => {
    const ajeno = jwt.sign({ rol: 'ADMIN' }, SECRETO, { subject: 'x' })
    expect(() => tokens.verificar(ajeno)).toThrow(UnauthorizedError)
  })

  test('un token vencido es 401 con un mensaje propio', () => {
    const vencido = jwt.sign({ rol: 'COLECTIVO', exp: Math.floor(Date.now() / 1000) - 10 }, SECRETO, {
      subject: 'x'
    })
    expect(() => tokens.verificar(vencido)).toThrow('La sesión venció')
  })

  test('no acepta tokens sin firma (alg none)', () => {
    const sinFirma = jwt.sign({ rol: 'COLECTIVO' }, null, { algorithm: 'none', subject: 'x' })
    expect(() => tokens.verificar(sinFirma)).toThrow(UnauthorizedError)
  })

  test('sin secreto configurado no firma', () => {
    expect(() => new TokenService({}).firmar(colectivo)).toThrow('JWT_SECRET')
  })
})

describe('PasswordService', () => {
  // 4 rondas: el mínimo de bcrypt, para que el test sea rápido.
  const passwords = new PasswordService({ rondas: 4 })

  test('el hash no es la contraseña y solo coincide con ella', async () => {
    const hash = await passwords.hashear('una-clave-segura')
    expect(hash).not.toContain('una-clave-segura')
    await expect(passwords.coincide('una-clave-segura', hash)).resolves.toBe(true)
    await expect(passwords.coincide('otra-clave', hash)).resolves.toBe(false)
  })
})
