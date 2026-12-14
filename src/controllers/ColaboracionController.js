export class ColaboracionController {
  constructor(colaboracionService) {
    this.colaboracionService = colaboracionService
  }

  findByProyectoId(req, res) {
    const { proyectoId } = req.params

    return this.colaboracionService.findByProyectoId(proyectoId).then((colaboraciones) => {
      res.status(200).json(colaboraciones)
    })
  }

  // GET /colectivos/:colectivoId/proyectos/:proyectoId/colaboraciones: incluye el contacto.
  findByProyectoDelColectivo(req, res) {
    const { colectivoId, proyectoId } = req.params

    return this.colaboracionService
      .findByProyectoDelColectivo(colectivoId, proyectoId)
      .then((colaboraciones) => {
        res.status(200).json(colaboraciones)
      })
  }

  findByColaboradorId(req, res) {
    const { colaboradorId } = req.params

    return this.colaboracionService.findByColaboradorId(colaboradorId).then((colaboraciones) => {
      res.status(200).json(colaboraciones)
    })
  }

  findById(req, res) {
    const { id } = req.params

    return this.colaboracionService.findById(id).then((colaboracion) => {
      res.status(200).json(colaboracion)
    })
  }

  // POST /proyectos/:proyectoId/colaboraciones: el proyecto viene en la URL.
  create(req, res) {
    const { proyectoId } = req.params
    const { perfilId, colaboradorId, anonima } = req.json

    return this.colaboracionService
      .create(proyectoId, perfilId, colaboradorId, anonima)
      .then((colaboracion) => {
        res.status(201).location(`/colaboraciones/${colaboracion.id}`).json(colaboracion)
      })
  }

  update(req, res) {
    const { id } = req.params

    return this.colaboracionService.update(id, req.json).then((colaboracion) => {
      res.status(200).json(colaboracion)
    })
  }

  delete(req, res) {
    const { id } = req.params

    return this.colaboracionService.delete(id).then(() => {
      res.status(204).send()
    })
  }
}
