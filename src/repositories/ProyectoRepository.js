import mongoose from 'mongoose'
import { ProyectoModel } from '../models/ProyectoModel.js'
import { EstadoProyecto } from '../domains/enums/EstadoProyecto.js'

export class ProyectoRepository {
  constructor() {
    this.model = ProyectoModel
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

  findByColectivoId(colectivoId) {
    if (!mongoose.isValidObjectId(colectivoId)) {
      return Promise.resolve([])
    }
    // El campo se llama `colectivo`: es la referencia al colectivo dueño.
    return this.model.find({ colectivo: colectivoId, eliminado: { $ne: true } })
  }

  create(proyecto) {
    const nuevoProyecto = new this.model(proyecto)
    return nuevoProyecto.save()
  }

  save(documento) {
    // `documento` viene de findById: save() manda solo los campos modificados ($set).
    return documento.save()
  }

  update(id, proyectoModificado) {
    if (!mongoose.isValidObjectId(id)) {
      return Promise.resolve(null)
    }
    return this.model.findOneAndUpdate(
      { _id: id, eliminado: { $ne: true } },
      proyectoModificado,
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

  buscarParaHabilidades({ habilidades, excluirIds = [] }) {
    if (habilidades.length === 0) {
      return Promise.resolve([])
    }
    // Prefiltro que usa el índice: algún perfil pide alguna de sus habilidades.
    // La regla exacta (todas las requeridas de un perfil) la aplica el dominio.
    return this.model
      .find({
        eliminado: { $ne: true },
        estado: EstadoProyecto.VIGENTE,
        _id: { $nin: excluirIds },
        'perfiles.habilidadesRequeridas.codigo': { $in: habilidades }
      })
      .sort({ _id: 1 })
  }
}
