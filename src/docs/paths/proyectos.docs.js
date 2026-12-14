import { z } from 'zod'
import {
  ProyectoSchema,
  FinalizarProyectoSchema,
  ProyectosSugeridosQuerySchema
} from '../../schemas/ProyectoSchema.js'
import { EstadoProyecto } from '../../domains/enums/EstadoProyecto.js'
import { ObjectIdSchema, idParams, pathParams } from '../components/params.docs.js'
import { errorResponses } from '../components/errors.docs.js'
import { PerfilResponse } from './perfiles.docs.js'

const ejemplo = {
  titulo: 'Mapa de murales',
  descripcion: 'Mapa interactivo con los murales del colectivo en la ciudad'
}

const ProyectoInput = ProyectoSchema.meta({
  id: 'ProyectoInput',
  description: 'Los perfiles se agregan después, por /perfiles.',
  example: ejemplo
})
const FinalizarProyectoInput = FinalizarProyectoSchema.meta({
  id: 'FinalizarProyectoInput',
  example: { estado: EstadoProyecto.FINALIZADO }
})
const SugeridosQuery = ProyectosSugeridosQuerySchema.meta({
  description: 'Colaboradora para la que se buscan proyectos'
})

// Coincide con toDTO() de ProyectoService.
const ProyectoResponse = z
  .object({
    id: ObjectIdSchema,
    titulo: z.string(),
    descripcion: z.string(),
    colectivoId: ObjectIdSchema,
    perfiles: z.array(PerfilResponse),
    estado: z.enum(Object.values(EstadoProyecto))
  })
  .meta({
    id: 'Proyecto',
    example: {
      id: '66f0c0ffee0000000000aa01',
      ...ejemplo,
      colectivoId: '66f0c0ffee0000000000dd01',
      perfiles: [],
      estado: EstadoProyecto.VIGENTE
    }
  })

// Coincide con toSugeridoDTO() de ProyectoService.
const ProyectoSugeridoResponse = z
  .object({
    id: ObjectIdSchema,
    titulo: z.string(),
    descripcion: z.string(),
    colectivoId: ObjectIdSchema,
    estado: z.enum(Object.values(EstadoProyecto)),
    perfilesQueEncajan: z.array(
      PerfilResponse.extend({
        coincidenciasOpcionales: z
          .number()
          .meta({ description: 'Cuántas habilidades opcionales del perfil tiene la colaboradora' })
      })
    )
  })
  .meta({ id: 'ProyectoSugerido' })

const json = (schema) => ({ 'application/json': { schema } })
const delColectivo = pathParams({ colectivoId: 'Id del colectivo' })
const delProyecto = pathParams({
  colectivoId: 'Id del colectivo dueño del proyecto',
  proyectoId: 'Id del proyecto'
})

export const proyectosPaths = {
  '/proyectos': {
    get: {
      tags: ['Proyectos'],
      summary: 'Listar los proyectos de toda la plataforma',
      responses: {
        200: { description: 'Lista de proyectos', content: json(z.array(ProyectoResponse)) }
      }
    }
  },
  '/proyectos/sugeridos': {
    get: {
      tags: ['Búsquedas'],
      summary: 'Buscar proyectos para una colaboradora',
      description:
        'Criterio: proyectos vigentes con al menos un perfil del que la colaboradora tiene **todas** las habilidades requeridas. ' +
        'Para cada proyecto se devuelven esos perfiles con `coincidenciasOpcionales` (cuántas de las opcionales también tiene). ' +
        'Se ordena por la mejor coincidencia en opcionales. No incluye los proyectos donde ya colabora.',
      requestParams: { query: SugeridosQuery },
      responses: {
        200: {
          description: 'Proyectos sugeridos',
          content: json(z.array(ProyectoSugeridoResponse))
        },
        ...errorResponses(400, 404)
      }
    }
  },
  '/proyectos/{id}': {
    get: {
      tags: ['Proyectos'],
      summary: 'Obtener un proyecto por id',
      requestParams: idParams('Id del proyecto'),
      responses: {
        200: { description: 'El proyecto', content: json(ProyectoResponse) },
        ...errorResponses(404)
      }
    }
  },
  '/colectivos/{colectivoId}/proyectos': {
    get: {
      tags: ['Proyectos'],
      summary: 'Listar los proyectos de un colectivo',
      requestParams: delColectivo,
      responses: {
        200: { description: 'Proyectos del colectivo', content: json(z.array(ProyectoResponse)) },
        ...errorResponses(404)
      }
    },
    post: {
      tags: ['Proyectos'],
      summary: 'Crear un proyecto en el colectivo',
      description: 'Devuelve la URL del proyecto en el header Location.',
      requestParams: delColectivo,
      requestBody: { required: true, content: json(ProyectoInput) },
      responses: {
        201: { description: 'Proyecto creado', content: json(ProyectoResponse) },
        ...errorResponses(400, 404)
      }
    }
  },
  '/colectivos/{colectivoId}/proyectos/{proyectoId}': {
    get: {
      tags: ['Proyectos'],
      summary: 'Obtener un proyecto del colectivo',
      requestParams: delProyecto,
      responses: {
        200: { description: 'El proyecto', content: json(ProyectoResponse) },
        ...errorResponses(404)
      }
    },
    put: {
      tags: ['Proyectos'],
      summary: 'Modificar título y descripción',
      description:
        'El estado y los perfiles se conservan. Si el proyecto está finalizado responde 400.',
      requestParams: delProyecto,
      requestBody: { required: true, content: json(ProyectoInput) },
      responses: {
        200: { description: 'Proyecto actualizado', content: json(ProyectoResponse) },
        ...errorResponses(400, 404)
      }
    },
    patch: {
      tags: ['Proyectos'],
      summary: 'Finalizar (cerrar) el proyecto',
      description:
        'Cierre manual por el colectivo. Después no se puede anotar nadie ni editar sus perfiles o logros.',
      requestParams: delProyecto,
      requestBody: { required: true, content: json(FinalizarProyectoInput) },
      responses: {
        200: { description: 'Proyecto finalizado', content: json(ProyectoResponse) },
        ...errorResponses(400, 404)
      }
    },
    delete: {
      tags: ['Proyectos'],
      summary: 'Eliminar un proyecto del colectivo',
      requestParams: delProyecto,
      responses: {
        204: { description: 'Proyecto eliminado' },
        ...errorResponses(404)
      }
    }
  }
}
