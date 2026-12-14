// Lectura pública de los perfiles de un proyecto. El alta y la edición son del colectivo
// dueño y viven en ColectivoController (/colectivos/:colectivoId/proyectos/:proyectoId/perfiles).
export class PerfilController {
  /** @param {PerfilService} perfilService */
  constructor(perfilService) {
    this.perfilService = perfilService
  }

  findAll(req, res) {
    return this.perfilService.findAll(req.params.proyectoId).then((perfiles) => {
      res.status(200).json(perfiles)
    })
  }

  findById(req, res) {
    const { proyectoId, perfilId } = req.params
    return this.perfilService.findById(proyectoId, perfilId).then((perfil) => {
      res.status(200).json(perfil)
    })
  }
}
