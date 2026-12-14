import mongoose from 'mongoose'
import { Colectivo } from '../domains/Colectivo.js'
import { TipoColectivo } from '../domains/enums/TipoColectivo.js'
import { TipoUbicacion } from '../domains/enums/TipoUbicacion.js'

const colectivoSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, unique: true, trim: true },
    descripcion: { type: String, required: true },
    tipo: { type: String, enum: Object.values(TipoColectivo), required: true },
    ubicacion: {
      tipo: { type: String, enum: Object.values(TipoUbicacion) },
      texto: String
    },
    eliminado: { type: Boolean, default: false }
  },
  { timestamps: true, versionKey: false, collection: 'colectivos' }
)

// Conecta el schema con el modelo de dominio
colectivoSchema.loadClass(Colectivo)

// Este modelo de la base de datos, es el que usa el repositorio
export const ColectivoModel = mongoose.model('Colectivo', colectivoSchema)
