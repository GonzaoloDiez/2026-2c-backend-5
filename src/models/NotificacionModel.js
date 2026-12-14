import mongoose from 'mongoose'
import { Notificacion, Destinatario } from '../domains/Notificacion.js'

const notificacionSchema = new mongoose.Schema(
  {
    destinatarioTipo: { type: String, enum: Object.values(Destinatario), required: true },
    destinatarioId: { type: mongoose.Schema.Types.ObjectId, required: true },
    titulo: { type: String, required: true, trim: true },
    texto: { type: String, default: '', trim: true },
    referenciaPerfil: {
      type: new mongoose.Schema({
        proyectoId: String,
        proyectoTitulo: String,
        perfilId: String,
        descripcion: String
      }, { _id: false })
    },
    referenciaColaboradora: {
      type: new mongoose.Schema({
        colaboradorId: String,
        nombre: String
      }, { _id: false })
    },
    // Ruta del front a la que lleva (por ejemplo, /panel/proyectos/:id)
    enlace: { type: String, default: null },
    fecha: { type: Date, required: true, default: Date.now },
    leida: { type: Boolean, default: false }
  },
  { timestamps: true, versionKey: false, collection: 'notificaciones' }
)

// La bandeja de cada destinatario se lee filtrando por él y ordenando por fecha.
notificacionSchema.index({ destinatarioTipo: 1, destinatarioId: 1, fecha: -1 })

notificacionSchema.loadClass(Notificacion)

export const NotificacionModel = mongoose.model('Notificacion', notificacionSchema)
