import mongoose from 'mongoose'
import { Logro } from '../domains/Logro.js'

const logroSchema = new mongoose.Schema(
  {
    proyectoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Proyecto', required: true },
    titulo: { type: String, required: true, trim: true },
    descripcion: { type: String, default: '' },
    porcentajeConcrecion: { type: Number, required: true, min: 0, max: 100 },
    urlSistema: { type: String, default: null },
    urlCodigoFuente: { type: String, default: null },
    fecha: { type: Date, required: true, default: Date.now },
    eliminado: { type: Boolean, default: false }
  },
  { timestamps: true, versionKey: false, collection: 'logros' }
)

logroSchema.index({ proyectoId: 1, fecha: -1 })
logroSchema.loadClass(Logro)

export const LogroModel = mongoose.model('Logro', logroSchema)
