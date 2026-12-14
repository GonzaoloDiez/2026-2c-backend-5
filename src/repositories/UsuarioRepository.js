import mongoose from 'mongoose'
import { UsuarioModel } from '../models/UsuarioModel.js'

export class UsuarioRepository {
  constructor() {
    this.model = UsuarioModel
  }

  reset() {
    return this.model.deleteMany({})
  }

  findById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return Promise.resolve(null)
    }
    return this.model.findById(id)
  }

  findByEmail(email) {
    return this.model.findOne({ email })
  }

  // Única consulta que trae el hash de la contraseña: la usa el login para compararlo.
  findByEmailConPassword(email) {
    return this.model.findOne({ email }).select('+passwordHash')
  }

  existeEmail(email) {
    return this.model.exists({ email }).then((existe) => existe !== null)
  }

  create(usuario) {
    const nuevoUsuario = new this.model(usuario)
    return nuevoUsuario.save()
  }
}