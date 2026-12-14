import mongoose from 'mongoose'
import { ColaboracionModel } from '../models/ColaboracionModel.js'

// En la base se guardan solo las referencias; al leer se completan (populate)
// el proyecto y el colaborador. Qué se muestra de cada uno (anonimato, contacto)
// lo decide el DTO de ColaboracionService.
const POPULAR = [
  { path: 'proyecto', select: 'titulo colectivo' },
  { path: 'colaborador', select: 'nombreFantasia nombre apellido contacto' }
]

// Las colaboraciones siempre tienen `eliminado` (default false). Filtrar por igualdad,
// y no con $ne, permite usar los índices parciales del modelo.
const ACTIVA = { eliminado: false }

export class ColaboracionRepository {
  constructor() {
    this.model = ColaboracionModel
  }

  reset() {
    return this.model.deleteMany({})
  }

  findByProyectoId(proyectoId) {
    if (!mongoose.isValidObjectId(proyectoId)) {
      return Promise.resolve([])
    }
    return this.model
      .find({ proyecto: proyectoId, ...ACTIVA })
      .sort({ fecha: 1 })
      .populate(POPULAR)
  }

  findByColaboradorId(colaboradorId) {
    if (!mongoose.isValidObjectId(colaboradorId)) {
      return Promise.resolve([])
    }
    return this.model
      .find({ colaborador: colaboradorId, ...ACTIVA })
      .sort({ fecha: 1 })
      .populate(POPULAR)
  }

  findById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return Promise.resolve(null)
    }

    return this.model.findOne({ _id: id, ...ACTIVA }).populate(POPULAR)
  }

  // Ids de quienes ya colaboran en el proyecto: las búsquedas los excluyen.
  findColaboradorIdsByProyecto(proyectoId) {
    if (!mongoose.isValidObjectId(proyectoId)) {
      return Promise.resolve([])
    }
    return this.model.distinct('colaborador', { proyecto: proyectoId, ...ACTIVA })
  }

  // Ids de los proyectos donde ya colabora: las búsquedas los excluyen.
  findProyectoIdsByColaborador(colaboradorId) {
    if (!mongoose.isValidObjectId(colaboradorId)) {
      return Promise.resolve([])
    }
    return this.model.distinct('proyecto', { colaborador: colaboradorId, ...ACTIVA })
  }

  create(colaboracion) {
    const nuevaColaboracion = new this.model(colaboracion)
    return nuevaColaboracion.save().then((guardada) => {
      return guardada.populate(POPULAR)
    })
  }

  update(id, cambios) {
    if (!mongoose.isValidObjectId(id)) {
      return Promise.resolve(null)
    }

    return this.model
      .findOneAndUpdate({ _id: id, ...ACTIVA }, cambios, {
        returnDocument: 'after', // devuelve el documento ya modificado
        runValidators: true // aplica las validaciones del schema, que en los update vienen apagadas
      })
      .populate(POPULAR)
  }

  delete(id) {
    if (!mongoose.isValidObjectId(id)) {
      return Promise.resolve(null)
    }

    // Devuelve el documento dado de baja, o null si no existía o ya estaba dado de baja.
    return this.model.findOneAndUpdate(
      { _id: id, ...ACTIVA },
      { eliminado: true },
      { returnDocument: 'after' }
    )
  }
}
