import mongoose from 'mongoose'
import { LogroModel } from '../models/LogroModel.js'

export class LogroRepository {
  constructor() {
    this.model = LogroModel
  }

  reset() {
    return this.model.deleteMany({})
  }

  findByProyectoId(proyectoId) {
    if (!mongoose.isValidObjectId(proyectoId)) return Promise.resolve([])
    return this.model.find({ proyectoId, eliminado: { $ne: true } }).sort({ fecha: -1 })
  }

  findById(id) {
    if (!mongoose.isValidObjectId(id)) return Promise.resolve(null)
    return this.model.findOne({ _id: id, eliminado: { $ne: true } })
  }

  create(logro) {
    return new this.model(logro).save()
  }

  save(documento) {
    return documento.save()
  }

  delete(id) {
    if (!mongoose.isValidObjectId(id)) return Promise.resolve(null)
    return this.model.findOneAndUpdate(
      { _id: id, eliminado: { $ne: true } },
      { eliminado: true },
      { returnDocument: 'after' }
    )
  }
}
