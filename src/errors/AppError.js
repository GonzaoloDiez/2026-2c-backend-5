export class AppError extends Error {
  constructor(message, statusCode) {
    super(message)
    this.name = this.constructor.name
    this.statusCode = statusCode
    this.status = statusCode >= 500 ? 'error' : 'fail'
    this.timestamp = new Date().toISOString()
  }
}

// SE HIZO MAL LA PETICION, SEGURO FALTEN ALGUNOS CAMPOS
export class BadRequestError extends AppError {
  constructor(message, details = null) {
    super(message, 400)
    this.details = details
  }
}

// LA PETICION ES VALIDA, PERO NO SE PUEDE PROCESAR POR UNA REGLA DE NEGOCIO.
export class UnprocessableEntityError extends AppError {
  constructor(message) { super(message, 422) }
}

// QUIEN PIDE LA OPERACION NO TIENE PERMITIDO HACERLA (POR EJEMPLO, NO ES LA DESTINATARIA)
export class ForbiddenError extends AppError {
  constructor(message) { super(message, 403) }
}

// PUEDE SER CUANDO UN COLABORADOR SE INTENTA ANOTAR DOS VECES AL MISMO PROYECTO¿?
export class ConflictError extends AppError {
  constructor(message) { super(message, 409) }
}

// NO SE ENOCONTRO ALGO QUE SE PIDIO
export class NotFoundError extends AppError {
  constructor(message) { super(message, 404) }
}
