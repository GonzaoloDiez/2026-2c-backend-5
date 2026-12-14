export class ColaboradorController {
  constructor(colaboradorService) {
    this.colaboradorService = colaboradorService
  }

  findAll(req, res) {
    return this.colaboradorService.findAll().then((colaboradores) => {
      res.status(200).json(colaboradores)
    })
  }

  findById(req, res) {
    const { id } = req.params

    return this.colaboradorService.findById(id).then((colaborador) => {
      res.status(200).json(colaborador)
    })
  }

  create(req, res) {
    return this.colaboradorService.create(req.json).then((colaborador) => {
      res.status(201).location(`/colaboradores/${colaborador.id}`).json(colaborador)
    })
  }

  update(req, res) {
    const { id } = req.params

    return this.colaboradorService.update(id, req.json).then((colaborador) => {
      res.status(200).json(colaborador)
    })
  }

  patch(req, res) {
    const { id } = req.params

    return this.colaboradorService.patch(id, req.json).then((colaborador) => {
      res.status(200).json(colaborador)
    })
  }

  delete(req, res) {
    const { id } = req.params

    return this.colaboradorService.delete(id).then(() => {
      res.status(204).send()
    })
  }

  buscarParaPerfil(req, res) {
    return this.colaboradorService
      .buscarParaPerfil(req.consulta)
      .then((resultado) => {
        res.status(200).json(resultado)
      })
  }
}
