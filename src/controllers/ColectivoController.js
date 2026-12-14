export class ColectivoController {
  constructor(colectivoService) {
    this.colectivoService = colectivoService
  }

  findAll(req, res) {
    return this.colectivoService.findAll().then((colectivos) => {
      res.status(200).json(colectivos)
    })
  }

  findById(req, res) {
    const { id } = req.params

    return this.colectivoService.findById(id).then((colectivo) => {
      res.status(200).json(colectivo)
    })
  }

  create(req, res) {
    const { nombre, descripcion, ubicacion, tipo } = req.json

    return this.colectivoService
      .create(nombre, descripcion, ubicacion, tipo)
      .then((colectivo) => {
        res.status(201).location(`/colectivos/${colectivo.id}`).json(colectivo)
      })
  }

  update(req, res) {
    const { id } = req.params
    const { nombre, descripcion, ubicacion, tipo } = req.json

    return this.colectivoService
      .update(id, nombre, descripcion, ubicacion, tipo)
      .then((colectivo) => {
        res.status(200).json(colectivo)
      })
  }

  patch(req, res) {
    const { id } = req.params
    const cambios = req.json

    return this.colectivoService.patch(id, cambios).then((colectivo) => {
      res.status(200).json(colectivo)
    })
  }

  delete(req, res) {
    const { id } = req.params

    return this.colectivoService.delete(id).then(() => {
      res.status(204).send()
    })
  }

  // PROYECTOS

  getProyectos(req, res) {
    const { colectivoId } = req.params

    return this.colectivoService.getProyectos(colectivoId).then((proyectos) => {
      res.status(200).json(proyectos)
    })
  }

  getProyectoById(req, res) {
    const { colectivoId, proyectoId } = req.params

    return this.colectivoService
      .getProyectoById(colectivoId, proyectoId)
      .then((proyecto) => {
        res.status(200).json(proyecto)
      })
  }

  crearProyecto(req, res) {
    const { colectivoId } = req.params

    return this.colectivoService
      .crearProyecto(colectivoId, req.json)
      .then((proyecto) => {
        res
          .status(201)
          .location(`/colectivos/${colectivoId}/proyectos/${proyecto.id}`)
          .json(proyecto)
      })
  }

  actualizarProyecto(req, res) {
    const { colectivoId, proyectoId } = req.params

    return this.colectivoService
      .actualizarProyecto(colectivoId, proyectoId, req.json)
      .then((proyecto) => {
        res.status(200).json(proyecto)
      })
  }

  finalizarProyecto(req, res) {
    const { colectivoId, proyectoId } = req.params

    return this.colectivoService
      .finalizarProyecto(colectivoId, proyectoId)
      .then((proyecto) => {
        res.status(200).json(proyecto)
      })
  }

  eliminarProyecto(req, res) {
    const { colectivoId, proyectoId } = req.params

    return this.colectivoService
      .eliminarProyecto(colectivoId, proyectoId)
      .then(() => {
        res.status(204).send()
      })
  }

  // PERFILES

  getPerfiles(req, res) {
    const { colectivoId, proyectoId } = req.params

    return this.colectivoService
      .getPerfiles(colectivoId, proyectoId)
      .then((perfiles) => {
        res.status(200).json(perfiles)
      })
  }

  getPerfilById(req, res) {
    const { colectivoId, proyectoId, perfilId } = req.params

    return this.colectivoService
      .getPerfilById(colectivoId, proyectoId, perfilId)
      .then((perfil) => {
        res.status(200).json(perfil)
      })
  }

  crearPerfil(req, res) {
    const { colectivoId, proyectoId } = req.params

    return this.colectivoService
      .crearPerfil(colectivoId, proyectoId, req.json)
      .then((perfil) => {
        res
          .status(201)
          .location(`/colectivos/${colectivoId}/proyectos/${proyectoId}/perfiles/${perfil.id}`)
          .json(perfil)
      })
  }

  actualizarPerfil(req, res) {
    const { colectivoId, proyectoId, perfilId } = req.params

    return this.colectivoService
      .actualizarPerfil(colectivoId, proyectoId, perfilId, req.json)
      .then((perfil) => {
        res.status(200).json(perfil)
      })
  }

  modificarPerfil(req, res) {
    const { colectivoId, proyectoId, perfilId } = req.params

    return this.colectivoService
      .modificarPerfil(colectivoId, proyectoId, perfilId, req.json)
      .then((perfil) => {
        res.status(200).json(perfil)
      })
  }

  eliminarPerfil(req, res) {
    const { colectivoId, proyectoId, perfilId } = req.params

    return this.colectivoService
      .eliminarPerfil(colectivoId, proyectoId, perfilId)
      .then(() => {
        res.status(204).send()
      })
  }
}
