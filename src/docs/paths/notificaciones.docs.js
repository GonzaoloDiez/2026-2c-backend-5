import { z } from 'zod'
import { ObjectIdSchema, idParams } from '../components/params.docs.js'
import { errorResponses } from '../components/errors.docs.js'
import { PaginacionQuery, paginaDe } from '../components/paginacion.docs.js'
import { conToken } from '../components/seguridad.docs.js'

// Coincide con toDTO() de NotificacionService.
const NotificacionResponse = z
  .object({
    id: ObjectIdSchema,
    referenciaPerfil: z.object({
      proyectoId: ObjectIdSchema, proyectoTitulo: z.string(), perfilId: ObjectIdSchema, descripcion: z.string().optional()
    }).optional(),
    referenciaColaboradora: z.object({ colaboradorId: ObjectIdSchema, nombre: z.string() }).optional(),
    titulo: z.string(),
    texto: z.string(),
    enlace: z.string().nullable().meta({ description: 'Ruta del front a la que lleva el aviso' }),
    fecha: z.string().datetime(),
    leida: z.boolean()
  })
  .meta({
    id: 'Notificacion',
    example: {
      id: '66f0c0ffee0000000000ff01',
      titulo: 'Nueva postulación en «Mapa de murales»',
      texto: 'Una colaboradora se postuló a un perfil.',
      enlace: '/panel/proyectos/66f0c0ffee0000000000aa01',
      fecha: '2026-11-17T18:00:00.000Z',
      leida: false
    }
  })

const BandejaResponse = paginaDe(NotificacionResponse).extend({
  noLeidas: z.int().meta({ description: 'Cantidad total de notificaciones sin leer' })
})

const json = (schema) => ({ 'application/json': { schema } })

const bandeja = (dueno, parametro) => ({
  get: {
    tags: ['Notificaciones'],
    summary: `Listar las notificaciones de ${dueno}`,
    description: 'Solo la cuenta dueña (con su token). Primero las más recientes. Incluye postulaciones, cambios de estado y coincidencias al publicar o editar un perfil o al sumar habilidades. Los colectivos ven coincidencias de colaboradoras que aceptan mensajes.',
    security: conToken,
    requestParams: { ...idParams(`Id de ${dueno}`, parametro), query: PaginacionQuery },
    responses: {
      200: { description: 'Una página de notificaciones, con el total sin leer', content: json(BandejaResponse) },
      ...errorResponses(401, 403)
    }
  }
})

export const notificacionesPaths = {
  '/colaboradores/{colaboradorId}/notificaciones': bandeja('la colaboradora', 'colaboradorId'),
  '/colectivos/{colectivoId}/notificaciones': bandeja('el colectivo', 'colectivoId'),
  '/notificaciones/{id}/leida': {
    patch: {
      tags: ['Notificaciones'],
      summary: 'Marcar una notificación como leída',
      description: 'Solo su destinatario (sale del token). No lleva cuerpo.',
      security: conToken,
      requestParams: idParams('Id de la notificación'),
      requestBody: { required: false, content: json(z.object({})) },
      responses: {
        200: { description: 'La notificación, ya leída', content: json(NotificacionResponse) },
        ...errorResponses(400, 401, 403, 404)
      }
    }
  }
}
