import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js'

export const EsDuenio = (campo, parametro = campo, origen = 'params') => (req, _res, next) => {
  if (!req.usuario) {
    throw new UnauthorizedError('Se necesita iniciar sesión')
  }
  const propio = req.usuario[campo]
  const pedido = req[origen]?.[parametro]

  if (!propio || (pedido !== undefined && String(propio) !== String(pedido)) || (origen !== 'json' && pedido === undefined)) {
    throw new ForbiddenError('Solo la cuenta dueña puede hacer esta operación')
  }
  if (origen === 'json') req.json[parametro] = propio
  next()
}
