import mongoose from 'mongoose'
import { Colaboracion } from '../domains/Colaboracion.js'

const colaboracionSchema = new mongoose.Schema(
  {
    proyecto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Proyecto',
      required: true
    },
    colaborador: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Colaborador',
      required: true
    },
    perfilId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    // Copia del colectivo del proyecto: un proyecto nunca cambia de colectivo, así que
    // no queda desactualizada.
    colectivo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Colectivo',
      required: true
    },
    fecha: { type: Date, default: Date.now },
    anonima: { type: Boolean, default: false },
    eliminado: { type: Boolean, default: false }
  },
  { timestamps: true, versionKey: false, collection: 'colaboraciones' }
)

// Una colaboradora no puede anotarse dos veces al mismo perfil. El índice es parcial: si la
// colaboración se dio de baja, puede volver a anotarse. Por empezar con `proyecto` también
// sirve para listar las colaboraciones de un proyecto (las consultas filtran `eliminado: false`).
colaboracionSchema.index(
  { proyecto: 1, colaborador: 1, perfilId: 1 },
  { unique: true, partialFilterExpression: { eliminado: false } }
)
// Para el historial de cada colaboradora y para excluirla de las búsquedas.
colaboracionSchema.index(
  { colaborador: 1 },
  { partialFilterExpression: { eliminado: false } }
)

// Conecta el schema con el modelo de dominio
colaboracionSchema.loadClass(Colaboracion)

// Este modelo de la base de datos, es el que usa el repositorio
export const ColaboracionModel = mongoose.model(
  'Colaboracion',
  colaboracionSchema
)
