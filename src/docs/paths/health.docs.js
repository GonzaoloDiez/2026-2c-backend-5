import { z } from 'zod'

// Respuesta de GET /health. Los datos de ejemplo se ven en Swagger UI.
const HealthResponseSchema = z
  .object({
    status: z.literal('ok').meta({ description: 'Estado del servicio' }),
    timestamp: z.iso
      .datetime()
      .meta({ description: 'Momento en que se respondió (ISO 8601)' })
  })
  .meta({
    id: 'HealthResponse',
    example: { status: 'ok', timestamp: '2026-10-24T15:30:00.000Z' }
  })

export const healthPaths = {
  '/health': {
    get: {
      tags: ['Salud'],
      summary: 'Health check',
      description:
        'Indica que el servidor está arriba. Lo usan Render y el HEALTHCHECK del Dockerfile.',
      responses: {
        200: {
          description: 'El servicio está funcionando',
          content: {
            'application/json': { schema: HealthResponseSchema }
          }
        }
      }
    }
  }
}
