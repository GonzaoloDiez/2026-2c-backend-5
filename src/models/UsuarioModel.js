import mongoose from 'mongoose'
import { Usuario } from '../domains/Usuario.js'
import { Rol } from '../domains/enums/Rol.js'

const usuarioSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    rol: { type: String, enum: Object.values(Rol), required: true },
    colectivo: { type: mongoose.Schema.Types.ObjectId, ref: 'Colectivo', default: null },
    colaborador: { type: mongoose.Schema.Types.ObjectId, ref: 'Colaborador', default: null }
  },
  { timestamps: true, versionKey: false, collection: 'usuarios' }
)

usuarioSchema.loadClass(Usuario)

export const UsuarioModel = mongoose.model('Usuario', usuarioSchema)