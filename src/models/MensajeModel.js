import mongoose from 'mongoose'
import { Mensaje } from '../domains/Mensaje.js'

const mensajeSchema = new mongoose.Schema(
  {
    colectivoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Colectivo',
      required: true
    },
    colaboradorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Colaborador',
      required: true
    },
    proyectoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Proyecto',
      required: true
    },
    perfilId: { type: mongoose.Schema.Types.ObjectId, required: true },
    texto: { type: String, required: true, trim: true },
    fecha: { type: Date, required: true, default: Date.now },
    leido: { type: Boolean, default: false }
  },
  { timestamps: true, versionKey: false, collection: 'mensajes' }
)

// La bandeja de cada colaboradora se lee filtrando por ella y ordenando por fecha.
mensajeSchema.index({ colaboradorId: 1, fecha: -1 })

mensajeSchema.loadClass(Mensaje)

export const MensajeModel = mongoose.model('Mensaje', mensajeSchema)
