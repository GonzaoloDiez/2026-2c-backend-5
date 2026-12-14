import { z } from 'zod'

// Forma real que devuelve ErrorHandler (src/middlewares/ErrorHandler.js).
export const ErrorSchema = z
  .object({
    status: z.enum(['fail', 'error']).meta({ description: 'fail = error del cliente, error = error del servidor' }),
    message: z.string().meta({ description: 'Descripción del error' }),
    timestamp: z.iso.datetime(),
    details: z
      .array(z.unknown())
      .optional()
      .meta({ description: 'Detalle de validación (solo en errores 400 de zod)' })
  })
  .meta({
    id: 'Error',
    example: {
      status: 'fail',
      message: 'No se encontró un colectivo con el id \'66f0c0ffee0000000000abcd\'.',
      timestamp: '2026-10-24T15:30:00.000Z'
    }
  })

const descripciones = {
  400: 'Datos inválidos (validación de zod, regla de dominio o JSON mal formado)',
  403: 'Quien pide la operación no tiene permitido hacerla',
  404: 'No se encontró el recurso',
  409: 'Conflicto: el recurso ya existe o la operación no es válida en su estado actual',
  422: 'La petición es válida, pero una regla de negocio impide procesarla',
  500: 'Error interno del servidor'
}

// Uso: responses: { 200: {...}, ...errorResponses(400, 404) }
export const errorResponses = (...codigos) =>
  Object.fromEntries(
    codigos.map((codigo) => [
      codigo,
      {
        description: descripciones[codigo],
        content: { 'application/json': { schema: ErrorSchema } }
      }
    ])
  )
