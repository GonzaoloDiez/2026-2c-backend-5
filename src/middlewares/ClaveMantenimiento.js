import { timingSafeEqual } from 'node:crypto'
import { UnauthorizedError } from '../errors/AppError.js'

export const ClaveMantenimiento = (req, _res, next) => {
  const clave = process.env.CLAVE_MANTENIMIENTO
  const recibida = req.get('X-Clave-Mantenimiento')
  if (!clave || !recibida) {
    throw new UnauthorizedError('Se necesita la clave de mantenimiento')
  }
  const esperada = Buffer.from(clave)
  const proporcionada = Buffer.from(recibida)
  if (esperada.length !== proporcionada.length || !timingSafeEqual(esperada, proporcionada)) {
    throw new UnauthorizedError('Clave de mantenimiento inválida')
  }
  next()
}
