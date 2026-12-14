import mongoose from 'mongoose'
import { Habilidad } from '../domains/Habilidad.js'

const habilidadSchema = new mongoose.Schema(
  {
    // El código es el título normalizado y es el identificador de la API (/habilidades/:codigo).
    codigo: { type: String, required: true, unique: true, trim: true },
    titulo: { type: String, required: true, trim: true },
    descripcion: { type: String, required: true, trim: true },
    eliminado: { type: Boolean, default: false }
  },
  { timestamps: true, versionKey: false, collection: 'habilidades' }
)

// Conecta el schema con el modelo de dominio
habilidadSchema.loadClass(Habilidad)

// Este modelo de la base de datos, es el que usa el repositorio
export const HabilidadModel = mongoose.model('Habilidad', habilidadSchema)
