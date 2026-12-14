export class HabilidadController {
  constructor(habilidadService) {
    this.habilidadService = habilidadService
  }

  findAll(req, res) {
    return this.habilidadService.findAll().then((habilidades) => {
      res.status(200).json(habilidades)
    })
  }

  findByCodigo(req, res) {
    const { codigo } = req.params

    return this.habilidadService.findByCodigo(codigo).then((habilidad) => {
      res.status(200).json(habilidad)
    })
  }

  create(req, res) {
    const { titulo, descripcion } = req.json

    return this.habilidadService
      .create(titulo, descripcion)
      .then((habilidad) => {
        res.status(201).location(`/habilidades/${habilidad.codigo}`).json(habilidad)
      })
  }

  update(req, res) {
    const { codigo } = req.params
    const { titulo, descripcion } = req.json

    return this.habilidadService
      .update(codigo, titulo, descripcion)
      .then((habilidad) => {
        res.status(200).json(habilidad)
      })
  }

  patch(req, res) {
    const { codigo } = req.params

    return this.habilidadService.patch(codigo, req.json).then((habilidad) => {
      res.status(200).json(habilidad)
    })
  }

  delete(req, res) {
    const { codigo } = req.params

    return this.habilidadService.delete(codigo).then(() => {
      res.status(204).send()
    })
  }
}
