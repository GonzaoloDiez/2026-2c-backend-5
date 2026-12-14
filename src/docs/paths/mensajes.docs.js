import { z } from 'zod'
import {
  MensajeLeidoSchema,
  MensajeSchema
} from '../../schemas/MensajeSchema.js'
import { ObjectIdSchema, idParams } from '../components/params.docs.js'
import { errorResponses } from '../components/errors.docs.js'

const ejemplo = {
  colectivoId: '66f0c0ffee0000000000aa01',
  colaboradorId: '66f0c0ffee0000000000bb01',
  proyectoId: '66f0c0ffee0000000000cc01',
  perfilId: '66f0c0ffee0000000000dd01',
  texto: 'Hola, nos gustaría contactarte por tu perfil.'
}

const MensajeInput = MensajeSchema.meta({
  id: 'MensajeInput',
  example: ejemplo
})
const MensajeLeidoInput = MensajeLeidoSchema.meta({
  id: 'MensajeLeidoInput',
  example: { colaboradorId: ejemplo.colaboradorId }
})

const MensajeResponse = z
  .object({
    id: ObjectIdSchema,
    colectivoId: ObjectIdSchema,
    colaboradorId: ObjectIdSchema,
    proyectoId: ObjectIdSchema,
    perfilId: ObjectIdSchema,
    texto: z.string(),
    fecha: z.string().datetime(),
    leido: z.boolean()
  })
  .meta({
    id: 'Mensaje',
    example: {
      id: '66f0c0ffee0000000000ee01',
      ...ejemplo,
      fecha: '2026-10-24T18:00:00.000Z',
      leido: false
    }
  })

const json = (schema) => ({ 'application/json': { schema } })
const colaboradorParams = idParams('Id del colaborador destinatario', 'colaboradorId')

export const mensajesPaths = {
  '/mensajes': {
    post: {
      tags: ['Mensajes'],
      summary: 'Enviar un mensaje a un colaborador',
      description:
        'El colectivo envía un mensaje interno a una persona colaboradora por un proyecto y perfil determinados.',
      requestBody: { required: true, content: json(MensajeInput) },
      responses: {
        201: { description: 'Mensaje enviado', content: json(MensajeResponse) },
        ...errorResponses(400, 404, 422)
      }
    }
  },
  '/colaboradores/{colaboradorId}/mensajes': {
    get: {
      tags: ['Mensajes'],
      summary: 'Listar mensajes recibidos por un colaborador',
      requestParams: colaboradorParams,
      responses: {
        200: {
          description: 'Mensajes recibidos por el colaborador',
          content: json(z.array(MensajeResponse))
        },
        ...errorResponses(404)
      }
    }
  },
  '/mensajes/{id}/leido': {
    patch: {
      tags: ['Mensajes'],
      summary: 'Marcar un mensaje como leído',
      description:
        'El colaborador indicado debe ser el destinatario del mensaje; de lo contrario responde 403.',
      requestParams: idParams('Id del mensaje'),
      requestBody: { required: true, content: json(MensajeLeidoInput) },
      responses: {
        200: { description: 'Mensaje marcado como leído', content: json(MensajeResponse) },
        ...errorResponses(400, 403, 404)
      }
    }
  }
}
