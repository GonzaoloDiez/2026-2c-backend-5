import { leerPaginacion } from '../utils/paginacion.js'
import { Destinatario } from '../domains/Notificacion.js'

export class NotificacionController {
  constructor(notificacionService) {
    this.notificacionService = notificacionService
  }

  // GET /colaboradores/:colaboradorId/notificaciones
  findByColaborador(req, res) {
    return this.notificacionService
      .findByDestinatario(Destinatario.COLABORADOR, req.params.colaboradorId, leerPaginacion(req.query))
      .then((pagina) => res.status(200).json(pagina))
  }

  // GET /colectivos/:colectivoId/notificaciones
  findByColectivo(req, res) {
    return this.notificacionService
      .findByDestinatario(Destinatario.COLECTIVO, req.params.colectivoId, leerPaginacion(req.query))
      .then((pagina) => res.status(200).json(pagina))
  }

  // PATCH /notificaciones/:id/leida (quién la marca sale del token)
  marcarComoLeida(req, res) {
    return this.notificacionService
      .marcarComoLeida(req.params.id, req.usuario)
      .then((notificacion) => res.status(200).json(notificacion))
  }
}
