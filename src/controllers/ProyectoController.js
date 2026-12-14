// Lecturas globales de proyectos. El alta, la modificación, la finalización y la baja
// viven anidadas en ColectivoController (/colectivos/:colectivoId/proyectos).
export class ProyectoController {
  /** @param {ProyectoService} proyectoService */
  constructor(proyectoService) {
    this.proyectoService = proyectoService
  }

  findAll(req, res) {
    return this.proyectoService.findAll().then((proyectos) => {
      res.status(200).json(proyectos)
    })
  }

  findById(req, res) {
    const { id } = req.params

    return this.proyectoService.findById(id).then((proyecto) => {
      res.status(200).json(proyecto)
    })
  }

  buscarParaColaborador(req, res) {
    return this.proyectoService
      .buscarParaColaborador(req.consulta)
      .then((resultado) => {
        res.status(200).json(resultado)
      })
  }
}
