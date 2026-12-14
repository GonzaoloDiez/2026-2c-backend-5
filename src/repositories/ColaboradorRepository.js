import mongoose from 'mongoose'
import { ColaboradorModel } from '../models/ColaboradorModel.js'

export class ColaboradorRepository {
  constructor() {
    this.model = ColaboradorModel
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

  create(colaborador) {
    const nuevoColaborador = new this.model(colaborador)
    return nuevoColaborador.save()
  }

  save(documento) {
    // `documento` viene de findById: save() manda solo los campos modificados ($set).
    return documento.save()
  }

  update(id, colaboradorModificado) {
    if (!mongoose.isValidObjectId(id)) {
      return Promise.resolve(null)
    }
    return this.model.findOneAndUpdate(
      { _id: id, eliminado: { $ne: true } },
      colaboradorModificado,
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

  buscarParaPerfil({ requeridas, excluirIds = [] }) {
    if (requeridas.length === 0) {
      return Promise.resolve([])
    }
    return this.model
      .find({
        eliminado: { $ne: true },
        _id: { $nin: excluirIds },
        'habilidades.codigo': { $all: requeridas }
      })
      .select('-contacto')
      .sort({ _id: 1 })
      .lean()
  }
}
