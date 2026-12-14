import { Usuario } from '../../src/domains/Usuario.js'
import { Rol } from '../../src/domains/enums/Rol.js'
import { DomainError } from '../../src/errors/DomainError.js'
import { describe, test, expect } from '@jest/globals'

const ID_COLECTIVO = '66f0c0ffee0000000000abcd'
const ID_COLABORADOR = '66f0c0ffee0000000000dcba'

const datos = (cambios = {}) => ({
  email: 'cuenta@ejemplo.org',
  passwordHash: '$2b$10$hash',
  rol: Rol.COLECTIVO,
  colectivo: ID_COLECTIVO,
  ...cambios
})

describe('Usuario', () => {
  test('normaliza el email a minúsculas y sin espacios', () => {
    const usuario = new Usuario(datos({ email: '  Cuenta@Ejemplo.ORG ' }))
    expect(usuario.email).toBe('cuenta@ejemplo.org')
  })

  test.each([undefined, '', 'sin-arroba', 'a@b'])('rechaza el email inválido %p', (email) => {
    expect(() => new Usuario(datos({ email }))).toThrow(DomainError)
  })

  test('exige el hash de la contraseña', () => {
    expect(() => new Usuario(datos({ passwordHash: undefined }))).toThrow(DomainError)
  })

  test('rechaza un rol desconocido', () => {
    expect(() => new Usuario(datos({ rol: 'SUPERUSUARIO' }))).toThrow('Rol inválido')
  })

  describe('el rol coincide con la entidad que representa', () => {
    test('COLECTIVO necesita un colectivo', () => {
      expect(() => new Usuario(datos({ colectivo: null }))).toThrow(DomainError)
    })

    test('COLECTIVO no puede representar además a una colaboradora', () => {
      expect(() => new Usuario(datos({ colaborador: ID_COLABORADOR }))).toThrow(DomainError)
    })

    test('COLABORADOR necesita una colaboradora y ningún colectivo', () => {
      expect(
        () => new Usuario(datos({ rol: Rol.COLABORADOR, colectivo: null, colaborador: ID_COLABORADOR }))
      ).not.toThrow()
      expect(() => new Usuario(datos({ rol: Rol.COLABORADOR, colectivo: null }))).toThrow(DomainError)
      expect(
        () => new Usuario(datos({ rol: Rol.COLABORADOR, colaborador: ID_COLABORADOR }))
      ).toThrow(DomainError)
    })
  })

  test('expone el id de su entidad como texto, venga como id o populada', () => {
    const conId = new Usuario(datos())
    expect(conId.colectivoId).toBe(ID_COLECTIVO)
    expect(conId.colaboradorId).toBeNull()

    const populada = new Usuario(datos({ colectivo: { _id: ID_COLECTIVO, nombre: 'X' } }))
    expect(populada.colectivoId).toBe(ID_COLECTIVO)
  })
})
