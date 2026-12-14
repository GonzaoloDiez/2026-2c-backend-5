import mongoose from 'mongoose'
import { Proyecto } from '../domains/Proyecto.js'
import { Perfil } from '../domains/Perfil.js'
import { EstadoProyecto } from '../domains/enums/EstadoProyecto.js'
import { ModalidadColaboracion } from '../domains/enums/ModalidadColaboracion.js'
import { UnidadCompromiso } from '../domains/enums/UnidadCompromiso.js'

// Código y título de cada habilidad: alcanza para mostrarla y para comparar por código.
const habilidadSchema = new mongoose.Schema(
  {
    codigo: { type: String, required: true },
    titulo: { type: String, required: true }
  },
  { _id: false }
)

// Los perfiles van embebidos en el proyecto: se leen y se modifican siempre con él.
// Cada uno tiene su propio _id, que es el que usa la API (/perfiles/:perfilId).
const perfilSchema = new mongoose.Schema({
  descripcion: { type: String, required: true, trim: true },
  habilidadesRequeridas: {
    type: [habilidadSchema],
    validate: {
      validator: (habilidades) => habilidades.length > 0,
      message: 'El perfil necesita al menos una habilidad requerida'
    }
  },
  habilidadesOpcionales: { type: [habilidadSchema], default: [] },
  tipoCompromiso: {
    cantidad: {
      type: Number,
      required: true,
      validate: {
        validator: (cantidad) => cantidad > 0,
        message: 'La cantidad de horas debe ser mayor a 0'
      }
    },
    tipo: { type: String, enum: Object.values(UnidadCompromiso), required: true }
  },
  modalidadesColaboracion: {
    type: [{ type: String, enum: Object.values(ModalidadColaboracion) }],
    validate: {
      validator: (modalidades) => modalidades.length > 0,
      message: 'Indicá al menos una modalidad de colaboración'
    }
  }
})

// Los perfiles guardados tienen los métodos del dominio (esApto).
perfilSchema.loadClass(Perfil)

const proyectoSchema = new mongoose.Schema(
  {
    titulo: { type: String, required: true, trim: true },
    descripcion: { type: String, required: true },
    colectivo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Colectivo',
      required: true
    },
    perfiles: { type: [perfilSchema], default: [] },
    estado: {
      type: String,
      enum: Object.values(EstadoProyecto),
      default: EstadoProyecto.VIGENTE
    },
    eliminado: { type: Boolean, default: false }
  },
  { timestamps: true, versionKey: false, collection: 'proyectos' }
)

proyectoSchema.index({ colectivo: 1 })
// Para buscar proyectos según las habilidades de una colaboradora (Entrega 2).
proyectoSchema.index({ 'perfiles.habilidadesRequeridas.codigo': 1 })

// Conecta el schema con el modelo de dominio
proyectoSchema.loadClass(Proyecto)

// Este modelo de la base de datos, es el que usa el repositorio
export const ProyectoModel = mongoose.model('Proyecto', proyectoSchema)
