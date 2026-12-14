export class FiltroController {
  constructor(filtroService) {
    this.filtroService = filtroService
  }

  // GET /proyectos/filtros: las opciones de los filtros de búsqueda de proyectos.
  opcionesDeProyectos(req, res) {
    return this.filtroService.opcionesDeProyectos().then((opciones) => {
      res.status(200).json(opciones)
    })
  }
}
