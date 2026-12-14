import bcrypt from 'bcryptjs'

// Hash de contraseñas con bcrypt (bcryptjs: JS puro, no compila nada nativo en la imagen Docker).
// Está aislado para poder reemplazarlo por un mock en los tests de AuthService.
export class PasswordService {
  constructor({ rondas = 10 } = {}) {
    this.rondas = rondas
  }

  hashear(password) {
    return bcrypt.hash(password, this.rondas)
  }

  coincide(password, passwordHash) {
    return bcrypt.compare(password, passwordHash)
  }
}
