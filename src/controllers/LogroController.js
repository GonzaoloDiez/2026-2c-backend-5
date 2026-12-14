export class LogroController {
  /** @param {LogroService} logroService */
  constructor(logroService) {
    this.logroService = logroService
  }

  findByProyecto(req, res) {
    return this.logroService.findByProyecto(req.params.proyectoId).then((logros) => {
      res.status(200).json(logros)
    })
  }

  findById(req, res) {
    const { proyectoId, logroId } = req.params
    return this.logroService.findById(proyectoId, logroId).then((logro) => {
      res.status(200).json(logro)
    })
  }

  create(req, res) {
    const { colectivoId, proyectoId } = req.params
    return this.logroService.create(colectivoId, proyectoId, req.json).then((logro) => {
      // La lectura de los logros es pública, bajo /proyectos.
      res.status(201).location(`/proyectos/${proyectoId}/logros/${logro.id}`).json(logro)
    })
  }

  update(req, res) {
    const { colectivoId, proyectoId, logroId } = req.params
    return this.logroService.update(colectivoId, proyectoId, logroId, req.json).then((logro) => {
      res.status(200).json(logro)
    })
  }

  patch(req, res) {
    const { colectivoId, proyectoId, logroId } = req.params
    return this.logroService.patch(colectivoId, proyectoId, logroId, req.json).then((logro) => {
      res.status(200).json(logro)
    })
  }

  delete(req, res) {
    const { colectivoId, proyectoId, logroId } = req.params
    return this.logroService.delete(colectivoId, proyectoId, logroId).then(() => {
      res.status(204).send()
    })
  }
}
