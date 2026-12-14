import { z } from 'zod'
import { PerfilSchema, PerfilPatchSchema } from '../../schemas/PerfilSchema.js'
import { UnidadCompromiso } from '../../domains/enums/UnidadCompromiso.js'
import { ModalidadColaboracion } from '../../domains/enums/ModalidadColaboracion.js'
import { ObjectIdSchema, pathParams } from '../components/params.docs.js'
import { errorResponses } from '../components/errors.docs.js'

const ejemplo = {
  descripcion: 'Interfaz del mapa interactivo',
  habilidadesRequeridasCodigo: ['desarrollo_web_react'],
  habilidadesOpcionalesCodigo: ['node_js_backend'],
  tipoCompromiso: { cantidad: 30, tipo: 'HORAS_TOTALES' },
  modalidadesColaboracion: ['GRATUITA']
}

const PerfilInput = PerfilSchema.meta({
  id: 'PerfilInput',
  description:
    'Las habilidades se envían por código y deben existir. Una habilidad no puede ser requerida y opcional a la vez.',
  example: ejemplo
})
const PerfilPatchInput = PerfilPatchSchema.meta({
  id: 'PerfilPatchInput',
  description: 'Cualquier subconjunto de los campos del perfil',
  example: { tipoCompromiso: { cantidad: 10, tipo: 'HORAS_SEMANALES' } }
})

const HabilidadRef = z.object({ codigo: z.string(), titulo: z.string() })

// Coincide con perfilToDTO() de PerfilService. Lo reutilizan proyectos y búsquedas.
export const PerfilResponse = z
  .object({
    id: ObjectIdSchema,
    descripcion: z.string(),
    habilidadesRequeridas: z.array(HabilidadRef),
    habilidadesOpcionales: z.array(HabilidadRef),
    tipoCompromiso: z.object({
      cantidad: z.number(),
      tipo: z.enum(Object.values(UnidadCompromiso))
    }),
    modalidadesColaboracion: z.array(z.enum(Object.values(ModalidadColaboracion)))
  })
  .meta({
    id: 'Perfil',
    example: {
      id: '66f0c0ffee0000000000ff01',
      descripcion: ejemplo.descripcion,
      habilidadesRequeridas: [{ codigo: 'desarrollo_web_react', titulo: 'Desarrollo Web React' }],
      habilidadesOpcionales: [{ codigo: 'node_js_backend', titulo: 'Node.js Backend' }],
      tipoCompromiso: ejemplo.tipoCompromiso,
      modalidadesColaboracion: ejemplo.modalidadesColaboracion
    }
  })

const json = (schema) => ({ 'application/json': { schema } })
const delProyecto = pathParams({
  colectivoId: 'Id del colectivo dueño del proyecto',
  proyectoId: 'Id del proyecto'
})
const delPerfil = pathParams({
  colectivoId: 'Id del colectivo dueño del proyecto',
  proyectoId: 'Id del proyecto',
  perfilId: 'Id del perfil'
})
const edicion =
  'La edición es del colectivo dueño del proyecto. Si el proyecto está finalizado responde 400.'

export const perfilesPaths = {
  '/colectivos/{colectivoId}/proyectos/{proyectoId}/perfiles': {
    get: {
      tags: ['Perfiles'],
      summary: 'Listar los perfiles de un proyecto del colectivo',
      requestParams: delProyecto,
      responses: {
        200: { description: 'Perfiles del proyecto', content: json(z.array(PerfilResponse)) },
        ...errorResponses(404)
      }
    },
    post: {
      tags: ['Perfiles'],
      summary: 'Agregar un perfil al proyecto',
      description: `${edicion} Devuelve la URL del perfil en el header Location.`,
      requestParams: delProyecto,
      requestBody: { required: true, content: json(PerfilInput) },
      responses: {
        201: { description: 'Perfil creado', content: json(PerfilResponse) },
        ...errorResponses(400, 404)
      }
    }
  },
  '/colectivos/{colectivoId}/proyectos/{proyectoId}/perfiles/{perfilId}': {
    get: {
      tags: ['Perfiles'],
      summary: 'Obtener un perfil',
      requestParams: delPerfil,
      responses: {
        200: { description: 'El perfil', content: json(PerfilResponse) },
        ...errorResponses(404)
      }
    },
    put: {
      tags: ['Perfiles'],
      summary: 'Reemplazar un perfil',
      description: `${edicion} Conserva el id del perfil.`,
      requestParams: delPerfil,
      requestBody: { required: true, content: json(PerfilInput) },
      responses: {
        200: { description: 'Perfil actualizado', content: json(PerfilResponse) },
        ...errorResponses(400, 404)
      }
    },
    patch: {
      tags: ['Perfiles'],
      summary: 'Modificar parcialmente un perfil',
      description: edicion,
      requestParams: delPerfil,
      requestBody: { required: true, content: json(PerfilPatchInput) },
      responses: {
        200: { description: 'Perfil actualizado', content: json(PerfilResponse) },
        ...errorResponses(400, 404)
      }
    },
    delete: {
      tags: ['Perfiles'],
      summary: 'Quitar un perfil del proyecto',
      description: edicion,
      requestParams: delPerfil,
      responses: {
        204: { description: 'Perfil eliminado' },
        ...errorResponses(400, 404)
      }
    }
  },
  '/proyectos/{proyectoId}/perfiles': {
    get: {
      tags: ['Perfiles'],
      summary: 'Listar los perfiles de un proyecto (lectura pública)',
      requestParams: pathParams({ proyectoId: 'Id del proyecto' }),
      responses: {
        200: { description: 'Perfiles del proyecto', content: json(z.array(PerfilResponse)) },
        ...errorResponses(404)
      }
    }
  },
  '/proyectos/{proyectoId}/perfiles/{perfilId}': {
    get: {
      tags: ['Perfiles'],
      summary: 'Obtener un perfil (lectura pública)',
      requestParams: pathParams({ proyectoId: 'Id del proyecto', perfilId: 'Id del perfil' }),
      responses: {
        200: { description: 'El perfil', content: json(PerfilResponse) },
        ...errorResponses(404)
      }
    }
  }
}
