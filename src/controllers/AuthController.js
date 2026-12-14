export class AuthController {
  constructor(authService) {
    this.authService = authService
  }

  registrarColectivo(req, res) {
    return this.authService.registrarColectivo(req.json).then((sesion) => {
      res.status(201).location(`/colectivos/${sesion.colectivo.id}`).json(sesion)
    })
  }

  registrarColaborador(req, res) {
    return this.authService.registrarColaborador(req.json).then((sesion) => {
      res.status(201).location(`/colaboradores/${sesion.colaborador.id}`).json(sesion)
    })
  }

  login(req, res) {
    return this.authService.login(req.json).then((sesion) => {
      res.status(200).json(sesion)
    })
  }

  me(req, res) {
    res.status(200).json(req.usuario)
  }
}
