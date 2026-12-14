import mongoose from 'mongoose'
import { ColectivoModel } from '../models/ColectivoModel.js'

export class ColectivoRepository {
  constructor() {
    this.model = ColectivoModel
  }

  reset() {
    return this.model.deleteMany({})
  }

  findAll() {
    return this.model.find({ eliminado: { $ne: true } })
  }

  findById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return Promise.resolve(null)
    }
    return this.model.findOne({ _id: id, eliminado: { $ne: true } })
  }

  create(colectivo) {
    const nuevoColectivo = new this.model(colectivo)
    return nuevoColectivo.save()
  }

  save(documento) {
    // `documento` viene de findById: save() manda solo los campos modificados ($set).
    return documento.save()
  }

  update(id, colectivoModificado) {
    if (!mongoose.isValidObjectId(id)) {
      return Promise.resolve(null)
    }
    return this.model.findOneAndUpdate(
      { _id: id, eliminado: { $ne: true } },
      colectivoModificado,
      {
        returnDocument: 'after', // devuelve el documento ya modificado
        runValidators: true // aplica required/enum del schema, que en los update vienen apagados
      }
    )
  }

  delete(id) {
    if (!mongoose.isValidObjectId(id)) {
      return Promise.resolve(null)
    }

    // Devuelve el documento dado de baja, o null si no existía o ya estaba dado de baja.
    return this.model.findOneAndUpdate(
      { _id: id, eliminado: { $ne: true } },
      { eliminado: true },
      { returnDocument: 'after' }
    )
  }
}
