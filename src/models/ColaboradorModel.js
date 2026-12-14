import mongoose from 'mongoose'
import { Colaborador } from '../domains/Colaborador.js'
import { Pronombre } from '../domains/enums/Pronombre.js'

const colaboradorSchema = new mongoose.Schema(
  {
    // Puede identificarse con nombre de fantasía, perfil de git o nombre y apellido.
    nombreFantasia: { type: String, trim: true, default: null },
    urlPerfilGit: { type: String, trim: true, default: null },
    nombre: { type: String, trim: true, default: null },
    apellido: { type: String, trim: true, default: null },
    pronombres: [{ type: String, enum: Object.values(Pronombre) }],
    presentacion: { type: String, trim: true, default: null },
    contacto: {
      mail: { type: String, trim: true },
      numeroTelefono: { type: String, trim: true }
    },
    // Código y título de cada habilidad: alcanza para mostrarla y para
    // validar colaboraciones, que comparan las habilidades por código.
    habilidades: [
      {
        _id: false,
        codigo: { type: String, required: true },
        titulo: { type: String, required: true }
      }
    ],
    // Consentimiento para recibir mensajes: si no lo dio, no se le puede escribir.
    aceptaContacto: { type: Boolean, default: false },
    eliminado: { type: Boolean, default: false }
    // `colaboraciones` no se persiste acá: viven en su propia colección.
  },
  { timestamps: true, versionKey: false, collection: 'colaboradores' }
)

// Para buscar colaboradoras según las habilidades de un perfil (Entrega 2).
colaboradorSchema.index({ 'habilidades.codigo': 1 })

// Conecta el schema con el modelo de dominio
colaboradorSchema.loadClass(Colaborador)

// Este modelo de la base de datos, es el que usa el repositorio
export const ColaboradorModel = mongoose.model('Colaborador', colaboradorSchema)
