import { UnauthorizedError } from '../errors/AppError.js'

const BEARER = /^Bearer\s+(\S+)$/i

export const Autenticar = (tokenService, authService) => (req, _res, next) => {
  const coincidencia = BEARER.exec(req.headers?.authorization ?? '')
  if (!coincidencia) {
    throw new UnauthorizedError(
      'Se necesita iniciar sesión: falta el header Authorization: Bearer <token>'
    )
  }
  const identidad = tokenService.verificar(coincidencia[1])
  return authService.me(identidad.id).then((cuenta) => {
    if (cuenta.rol !== identidad.rol || cuenta.colectivoId !== identidad.colectivoId ||
      cuenta.colaboradorId !== identidad.colaboradorId) {
      throw new UnauthorizedError('La cuenta cambió. Volvé a iniciar sesión')
    }
    req.usuario = cuenta
    next()
  })
}
