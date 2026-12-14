export class MensajeController {
  constructor(mensajeService) {
    this.mensajeService = mensajeService
  }

  create(req, res) {
    return this.mensajeService.create(req.json).then((mensaje) => {
      res.status(201).json(mensaje)
    })
  }

  findByColaboradorId(req, res) {
    const { colaboradorId } = req.params
    return this.mensajeService
      .findByColaboradorId(colaboradorId)
      .then((mensajes) => {
        res.status(200).json(mensajes)
      })
  }

  marcarComoLeido(req, res) {
    const { id } = req.params
    const { colaboradorId } = req.json

    return this.mensajeService
      .marcarComoLeido(id, colaboradorId)
      .then((mensaje) => {
        res.status(200).json(mensaje)
      })
  }
}
