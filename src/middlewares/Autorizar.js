import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js'

export const Autorizar = (...roles) => (req, _res, next) => {
  if (!req.usuario) throw new UnauthorizedError('Se necesita iniciar sesión')
  if (!roles.includes(req.usuario.rol)) {
    throw new ForbiddenError('El rol de la cuenta no permite esta operación')
  }
  next()
}
