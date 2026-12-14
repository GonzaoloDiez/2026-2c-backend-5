import { Rol } from './enums/Rol.js'
import { DomainError } from '../errors/DomainError.js'

export class Usuario {
  constructor({ email, passwordHash, rol, colectivo = null, colaborador = null }) {
    this.id = null
    this.setEmail(email)
    this.setPasswordHash(passwordHash)
    Usuario.validarRol({ rol, colectivo, colaborador })
    this.rol = rol
    this.colectivo = colectivo
    this.colaborador = colaborador
  }

  static normalizarEmail(email) {
    return typeof email === 'string' ? email.trim().toLowerCase() : email
  }

  setEmail(email) {
    const normalizado = Usuario.normalizarEmail(email)
    if (!normalizado || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizado)) {
      throw new DomainError('El email de la cuenta no es válido')
    }
    this.email = normalizado
  }

  // Nunca se guarda la contraseña: solo su hash (lo calcula PasswordService).
  setPasswordHash(passwordHash) {
    if (!passwordHash || typeof passwordHash !== 'string') {
      throw new DomainError('La cuenta necesita una contraseña')
    }
    this.passwordHash = passwordHash
  }

  static validarRol({ rol, colectivo, colaborador }) {
    if (!Object.values(Rol).includes(rol)) {
      throw new DomainError(
        `Rol inválido: ${rol}. Permitidos: ${Object.values(Rol).join(', ')}`
      )
    }
    const tieneColectivo = colectivo !== null && colectivo !== undefined
    const tieneColaborador = colaborador !== null && colaborador !== undefined

    if (rol === Rol.COLECTIVO && (!tieneColectivo || tieneColaborador)) {
      throw new DomainError('Una cuenta de colectivo debe estar asociada a un colectivo (y solo a uno)')
    }
    if (rol === Rol.COLABORADOR && (!tieneColaborador || tieneColectivo)) {
      throw new DomainError('Una cuenta de colaboradora debe estar asociada a una colaboradora (y solo a una)')
    }
  }

  // Id de la entidad que representa la cuenta.
  get colectivoId() {
    return this.colectivo ? String(this.colectivo._id ?? this.colectivo.id ?? this.colectivo) : null
  }

  get colaboradorId() {
    return this.colaborador ? String(this.colaborador._id ?? this.colaborador.id ?? this.colaborador) : null
  }
}
