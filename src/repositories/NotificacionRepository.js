import mongoose from 'mongoose'
import { Destinatario } from '../domains/Notificacion.js'
import { ColaboradorModel } from '../models/ColaboradorModel.js'
import { NotificacionModel } from '../models/NotificacionModel.js'
import { paginarConsulta, paginaVacia } from '../utils/paginacion.js'

export class NotificacionRepository {
  constructor() {
    this.model = NotificacionModel
  }

  reset() {
    return this.model.deleteMany({})
  }

  findById(id) {
    if (!mongoose.isValidObjectId(id)) return Promise.resolve(null)
    return this.model.findById(id)
  }

  // Devuelve { items, total }: ver paginarConsulta. Primero las más recientes.
  findByDestinatarioPaginated(tipo, id, paginacion) {
    if (!mongoose.isValidObjectId(id)) return paginaVacia()
    return paginarConsulta(
      this.model.find({ destinatarioTipo: tipo, destinatarioId: id, enlace: { $ne: '/mensajes' } }).sort({ fecha: -1, _id: -1 }),
      paginacion
    )
  }

  contarNoLeidas(tipo, id) {
    if (!mongoose.isValidObjectId(id)) return Promise.resolve(0)
    return this.model.countDocuments({ destinatarioTipo: tipo, destinatarioId: id, leida: false, enlace: { $ne: '/mensajes' } })
  }

  // En coincidencias, el consentimiento actual determina qué avisos se ven y se cuentan.
  async findBandejaColectivo(id, { page, limit }) {
    const vacia = { items: [], total: 0, noLeidas: 0 }
    if (!mongoose.isValidObjectId(id)) return vacia

    const [bandeja] = await this.model.aggregate([
      { $match: { destinatarioTipo: Destinatario.COLECTIVO, destinatarioId: new mongoose.Types.ObjectId(id), enlace: { $ne: '/mensajes' } } },
      { $sort: { fecha: -1, _id: -1 } },
      {
        $set: {
          contactoId: {
            $convert: { input: '$referenciaColaboradora.colaboradorId', to: 'objectId', onError: null, onNull: null }
          }
        }
      },
      {
        $lookup: {
          from: ColaboradorModel.collection.name,
          localField: 'contactoId',
          foreignField: '_id',
          pipeline: [
            { $match: { aceptaContacto: true, eliminado: { $ne: true } } },
            { $project: { _id: 1 } }
          ],
          as: 'contactables'
        }
      },
      { $match: { $or: [{ referenciaColaboradora: { $exists: false } }, { 'contactables.0': { $exists: true } }] } },
      { $unset: ['contactoId', 'contactables'] },
      {
        $facet: {
          items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          total: [{ $count: 'cantidad' }],
          noLeidas: [{ $match: { leida: false } }, { $count: 'cantidad' }]
        }
      }
    ])

    return {
      items: bandeja.items,
      total: bandeja.total[0]?.cantidad ?? 0,
      noLeidas: bandeja.noLeidas[0]?.cantidad ?? 0
    }
  }

  createMany(notificaciones) {
    if (notificaciones.length === 0) return Promise.resolve([])
    return this.model.insertMany(notificaciones)
  }

  save(notificacion) {
    return notificacion.save()
  }
}
