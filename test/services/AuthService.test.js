import { AuthService } from '../../src/services/AuthService.js'
import { Usuario } from '../../src/domains/Usuario.js'
import { Rol } from '../../src/domains/enums/Rol.js'
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError
} from '../../src/errors/AppError.js'
import { DomainError } from '../../src/errors/DomainError.js'
import { jest, describe, test, expect, beforeEach } from '@jest/globals'

const ID_USUARIO = '66f0c0ffee0000000000aaaa'
const ID_COLECTIVO = '66f0c0ffee0000000000abcd'
const ID_COLABORADOR = '66f0c0ffee0000000000dcba'

const DATOS_COLECTIVO = {
  nombre: 'Fundación Manos Abiertas',
  descripcion: 'Comedores barriales',
  ubicacion: { tipo: 'PROVINCIA', texto: 'Buenos Aires' },
  tipo: 'FUNDACION'
}
const DATOS_COLABORADORA = { nombreFantasia: 'lu_datos', habilidadesCodigo: ['analisis_de_datos'] }

const errorClaveDuplicada = () => Object.assign(new Error('E11000 duplicate key error'), { code: 11000 })

// Una cuenta guardada: como la devuelve Mongo, con id y los getters del dominio.
const cuentaGuardada = (datos) => {
  const usuario = new Usuario(datos)
  usuario.id = ID_USUARIO
  return usuario
}

let usuarioRepository
let colectivoService
let colaboradorService
let passwordService
let tokenService
let service

beforeEach(() => {
  usuarioRepository = {
    existeEmail: jest.fn().mockResolvedValue(false),
    create: jest.fn().mockImplementation((usuario) => {
      usuario.id = ID_USUARIO
      return Promise.resolve(usuario)
    }),
    findByEmailConPassword: jest.fn().mockResolvedValue(null),
    findById: jest.fn().mockResolvedValue(null)
  }
  colectivoService = {
    create: jest.fn().mockResolvedValue({ id: ID_COLECTIVO, ...DATOS_COLECTIVO }),
    delete: jest.fn().mockResolvedValue(undefined),
    findById: jest.fn().mockResolvedValue({ id: ID_COLECTIVO })
  }
  colaboradorService = {
    create: jest.fn().mockResolvedValue({ id: ID_COLABORADOR, nombreFantasia: 'lu_datos' }),
    delete: jest.fn().mockResolvedValue(undefined),
    findById: jest.fn().mockResolvedValue({ id: ID_COLABORADOR })
  }
  // El hash "real" no importa acá: se prueba en TokenService.test.js (PasswordService).
  passwordService = {
    hashear: jest.fn().mockImplementation((password) => Promise.resolve(`hash(${password})`)),
    coincide: jest
      .fn()
      .mockImplementation((password, hash) => Promise.resolve(hash === `hash(${password})`))
  }
  tokenService = { firmar: jest.fn().mockReturnValue('token-firmado') }

  service = new AuthService(
    usuarioRepository,
    colectivoService,
    colaboradorService,
    passwordService,
    tokenService
  )
})

describe('AuthService', () => {
  describe('registrarColectivo', () => {
    const registro = { email: 'Contacto@ManosAbiertas.org', password: 'una-clave-segura', ...DATOS_COLECTIVO }

    test('crea el colectivo y su cuenta, y devuelve la sesión iniciada', async () => {
      const sesion = await service.registrarColectivo(registro)

      expect(colectivoService.create).toHaveBeenCalledWith(
        DATOS_COLECTIVO.nombre,
        DATOS_COLECTIVO.descripcion,
        DATOS_COLECTIVO.ubicacion,
        DATOS_COLECTIVO.tipo
      )
      expect(sesion).toEqual({
        token: 'token-firmado',
        usuario: {
          id: ID_USUARIO,
          email: 'contacto@manosabiertas.org',
          rol: Rol.COLECTIVO,
          colectivoId: ID_COLECTIVO,
          colaboradorId: null
        },
        colectivo: { id: ID_COLECTIVO, ...DATOS_COLECTIVO }
      })
      expect(tokenService.firmar).toHaveBeenCalledWith(sesion.usuario)
    })

    test('guarda el hash, nunca la contraseña', async () => {
      await service.registrarColectivo(registro)

      const guardado = usuarioRepository.create.mock.calls[0][0]
      expect(guardado.passwordHash).toBe('hash(una-clave-segura)')
      expect(guardado).not.toHaveProperty('password')
    })

    test('con un email ya registrado es 409 y no crea el colectivo', async () => {
      usuarioRepository.existeEmail.mockResolvedValue(true)

      await expect(service.registrarColectivo(registro)).rejects.toThrow(ConflictError)
      expect(usuarioRepository.existeEmail).toHaveBeenCalledWith('contacto@manosabiertas.org')
      expect(colectivoService.create).not.toHaveBeenCalled()
    })

    test('si el colectivo no es válido, no se crea la cuenta', async () => {
      colectivoService.create.mockRejectedValue(new ConflictError('Ya existe un colectivo con ese nombre'))

      await expect(service.registrarColectivo(registro)).rejects.toThrow('Ya existe un colectivo')
      expect(usuarioRepository.create).not.toHaveBeenCalled()
    })

    test('si falla el alta de la cuenta, da de baja el colectivo recién creado', async () => {
      usuarioRepository.create.mockRejectedValue(new Error('Mongo caído'))

      await expect(service.registrarColectivo(registro)).rejects.toThrow('Mongo caído')
      expect(colectivoService.delete).toHaveBeenCalledWith(ID_COLECTIVO)
    })

    test('si otra cuenta tomó el email entre la validación y el alta, es 409 y deshace', async () => {
      usuarioRepository.create.mockRejectedValue(errorClaveDuplicada())

      await expect(service.registrarColectivo(registro)).rejects.toThrow(ConflictError)
      expect(colectivoService.delete).toHaveBeenCalledWith(ID_COLECTIVO)
    })

    test('si deshacer también falla, informa el error original', async () => {
      usuarioRepository.create.mockRejectedValue(errorClaveDuplicada())
      colectivoService.delete.mockRejectedValue(new Error('no se pudo borrar'))

      await expect(service.registrarColectivo(registro)).rejects.toThrow(ConflictError)
    })
  })

  describe('registrarColaborador', () => {
    test('crea la colaboradora y su cuenta, sin pasarle las credenciales', async () => {
      const sesion = await service.registrarColaborador({
        email: 'lu@example.com',
        password: 'una-clave-segura',
        ...DATOS_COLABORADORA
      })

      expect(colaboradorService.create).toHaveBeenCalledWith(DATOS_COLABORADORA)
      expect(sesion.usuario).toMatchObject({
        rol: Rol.COLABORADOR,
        colaboradorId: ID_COLABORADOR,
        colectivoId: null
      })
      expect(sesion.colaborador.id).toBe(ID_COLABORADOR)
    })

    test('si falla el alta de la cuenta, da de baja la colaboradora', async () => {
      usuarioRepository.create.mockRejectedValue(new Error('Mongo caído'))

      await expect(
        service.registrarColaborador({ email: 'lu@example.com', password: 'x'.repeat(8), ...DATOS_COLABORADORA })
      ).rejects.toThrow('Mongo caído')
      expect(colaboradorService.delete).toHaveBeenCalledWith(ID_COLABORADOR)
    })
  })

  describe('login', () => {
    beforeEach(() => {
      usuarioRepository.findByEmailConPassword.mockResolvedValue(
        cuentaGuardada({
          email: 'contacto@manosabiertas.org',
          passwordHash: 'hash(una-clave-segura)',
          rol: Rol.COLECTIVO,
          colectivo: ID_COLECTIVO
        })
      )
    })

    test('con las credenciales correctas devuelve el token y la cuenta (sin el hash)', async () => {
      const sesion = await service.login({ email: ' CONTACTO@manosabiertas.org', password: 'una-clave-segura' })

      expect(usuarioRepository.findByEmailConPassword).toHaveBeenCalledWith('contacto@manosabiertas.org')
      expect(sesion.token).toBe('token-firmado')
      expect(sesion.usuario).toEqual({
        id: ID_USUARIO,
        email: 'contacto@manosabiertas.org',
        rol: Rol.COLECTIVO,
        colectivoId: ID_COLECTIVO,
        colaboradorId: null
      })
    })

    test('con un email inexistente o una contraseña incorrecta, el mismo 401', async () => {
      const contraseñaMal = await service
        .login({ email: 'contacto@manosabiertas.org', password: 'otra' })
        .catch((e) => e)
      usuarioRepository.findByEmailConPassword.mockResolvedValue(null)
      const emailMal = await service.login({ email: 'nadie@x.org', password: 'otra' }).catch((e) => e)

      expect(contraseñaMal).toBeInstanceOf(UnauthorizedError)
      expect(emailMal).toBeInstanceOf(UnauthorizedError)
      expect(contraseñaMal.message).toBe(emailMal.message)
      expect(tokenService.firmar).not.toHaveBeenCalled()
    })

    test('si el colectivo fue dado de baja, es 401', async () => {
      colectivoService.findById.mockRejectedValue(new NotFoundError('no existe'))

      await expect(
        service.login({ email: 'contacto@manosabiertas.org', password: 'una-clave-segura' })
      ).rejects.toThrow('La cuenta está dada de baja')
    })
  })

  describe('me', () => {
    test('devuelve la cuenta del token', async () => {
      usuarioRepository.findById.mockResolvedValue(
        cuentaGuardada({
          email: 'lu@example.com',
          passwordHash: 'h',
          rol: Rol.COLABORADOR,
          colaborador: ID_COLABORADOR
        })
      )

      await expect(service.me(ID_USUARIO)).resolves.toEqual({
        id: ID_USUARIO,
        email: 'lu@example.com',
        rol: Rol.COLABORADOR,
        colectivoId: null,
        colaboradorId: ID_COLABORADOR
      })
      expect(colaboradorService.findById).toHaveBeenCalledWith(ID_COLABORADOR)
    })

    test('si la cuenta ya no existe, es 401', async () => {
      await expect(service.me(ID_USUARIO)).rejects.toThrow(UnauthorizedError)
    })

    test('otros errores de la entidad no se disfrazan de 401', async () => {
      usuarioRepository.findById.mockResolvedValue(
        cuentaGuardada({ email: 'a@b.org', passwordHash: 'h', rol: Rol.COLECTIVO, colectivo: ID_COLECTIVO })
      )
      colectivoService.findById.mockRejectedValue(new DomainError('otro problema'))

      await expect(service.me(ID_USUARIO)).rejects.toThrow(DomainError)
    })
  })
})
