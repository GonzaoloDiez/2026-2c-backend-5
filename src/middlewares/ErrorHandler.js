import { ZodError } from 'zod'
import { AppError } from '../errors/AppError.js'
import { DomainError } from '../errors/DomainError.js'

const MENSAJES_DEL_BODY = {
  'entity.parse.failed': 'El cuerpo de la petición no es un JSON válido',
  'entity.too.large': 'El cuerpo de la petición es demasiado grande'
}

export const ErrorHandler = (error, req, res, _next) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      status: 'fail',
      message: 'Los datos enviados no son válidos',
      timestamp: new Date().toISOString(),
      details: error.issues
    })
  }

  if (error instanceof DomainError) {
    return res.status(400).json({
      status: 'fail',
      message: error.message,
      timestamp: new Date().toISOString()
    })
  }

  if (error instanceof AppError) {
    const respuesta = {
      status: error.status,
      message: error.message,
      timestamp: error.timestamp
    }
    if (error.details) respuesta.details = error.details

    return res.status(error.statusCode).json(respuesta)
  }

  // Errores de express.json(): traen su propio status (400 JSON inválido, 413 demasiado grande).
  if (error.type && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({
      status: 'fail',
      message: MENSAJES_DEL_BODY[error.type] ?? 'La petición no es válida',
      timestamp: new Date().toISOString()
    })
  }

  console.error(error)

  return res.status(500).json({
    status: 'error',
    message: 'Error interno del servidor',
    timestamp: new Date().toISOString()
  })
}
