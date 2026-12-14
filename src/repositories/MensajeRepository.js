import mongoose from 'mongoose'
import { MensajeModel } from '../models/MensajeModel.js'

export class MensajeRepository {
  constructor() {
    this.model = MensajeModel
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

  findByColaboradorId(colaboradorId) {
    if (!mongoose.isValidObjectId(colaboradorId)) {
      return Promise.resolve([])
    }
    return this.model.find({ colaboradorId }).sort({ fecha: -1 })
  }

  create(mensaje) {
    return new this.model(mensaje).save()
  }

  save(mensaje) {
    return mensaje.save()
  }
}
