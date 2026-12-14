import { z } from 'zod'
import {
  ColaboradorSchema,
  ColaboradorPatchSchema,
  ColaboradoresSugeridosQuerySchema
} from '../../schemas/ColaboradorSchema.js'
import { Pronombre } from '../../domains/enums/Pronombre.js'
import { ObjectIdSchema, idParams } from '../components/params.docs.js'
import { errorResponses } from '../components/errors.docs.js'

const ejemplo = {
  nombre: 'Lucía',
  apellido: 'Fernández',
  pronombres: ['ELLA'],
  presentacion: 'Analista de datos',
  contacto: { mail: 'lucia@codigoavoluntad.org', numeroTelefono: '+54 221 555-0101' },
  habilidadesCodigo: ['base_de_datos_sql', 'analisis_de_datos']
}

const reglaIdentificacion =
  'Debe identificarse con al menos uno de: nombreFantasia, urlPerfilGit, o nombre y apellido juntos.'

const ColaboradorInput = ColaboradorSchema.meta({
  id: 'ColaboradorInput',
  description: reglaIdentificacion,
  example: ejemplo
})
const ColaboradorPatchInput = ColaboradorPatchSchema.meta({
  id: 'ColaboradorPatchInput',
  description: 'Al menos uno de los campos. ' + reglaIdentificacion
})

const camposPublicos = {
  id: ObjectIdSchema,
  nombreFantasia: z.string().nullish(),
  urlPerfilGit: z.string().nullish(),
  nombre: z.string().nullish(),
  apellido: z.string().nullish(),
  pronombres: z.array(z.enum(Object.values(Pronombre))),
  presentacion: z.string().nullish(),
  aceptaContacto: z
    .boolean()
    .meta({ description: 'Si acepta que los colectivos le escriban por la mensajería' }),
  habilidades: z.array(z.object({ codigo: z.string(), titulo: z.string() }))
}

const ColaboradorResponse = z
  .object(camposPublicos)
  .meta({
    id: 'Colaborador',
    description:
      'No incluye los datos de contacto: se le escribe por la mensajería interna. El contacto solo lo ve el colectivo de un proyecto donde se anotó.',
    example: {
      id: '66f0c0ffee0000000000abcd',
      nombre: 'Lucía',
      apellido: 'Fernández',
      pronombres: ['ELLA'],
      presentacion: 'Analista de datos',
      aceptaContacto: true,
      habilidades: [
        { codigo: 'base_de_datos_sql', titulo: 'Base de Datos SQL' },
        { codigo: 'analisis_de_datos', titulo: 'Análisis de Datos' }
      ]
    }
  })

// Coincide con toCandidataDTO() de ColaboradorService.
const CandidataResponse = z
  .object({
    ...camposPublicos,
    coincidenciasOpcionales: z
      .number()
      .meta({ description: 'Cuántas habilidades opcionales del perfil tiene' })
  })
  .meta({ id: 'ColaboradoraSugerida' })

const SugeridosQuery = ColaboradoresSugeridosQuerySchema.meta({
  description: 'Perfil para el que se buscan colaboradoras'
})

const json = (schema) => ({ 'application/json': { schema } })
const params = idParams('Id del colaborador')

export const colaboradoresPaths = {
  '/colaboradores/sugeridos': {
    get: {
      tags: ['Búsquedas'],
      summary: 'Buscar colaboradoras para un perfil de un proyecto',
      description:
        'Criterio: quienes tienen **todas** las habilidades requeridas del perfil. Se ordena por `coincidenciasOpcionales` ' +
        '(cuántas de las opcionales también tienen). No filtra por consentimiento: `aceptaContacto` indica a quién se le ' +
        'puede escribir. No incluye a quienes ya colaboran en el proyecto. El proyecto tiene que ser del colectivo y estar vigente (si no, 400).',
      requestParams: { query: SugeridosQuery },
      responses: {
        200: {
          description: 'Colaboradoras sugeridas',
          content: json(z.array(CandidataResponse))
        },
        ...errorResponses(400, 404)
      }
    }
  },
  '/colaboradores': {
    get: {
      tags: ['Colaboradores'],
      summary: 'Listar colaboradores',
      responses: {
        200: {
          description: 'Lista de colaboradores',
          content: json(z.array(ColaboradorResponse))
        }
      }
    },
    post: {
      tags: ['Colaboradores'],
      summary: 'Crear un colaborador',
      description:
        'Las habilidades se envían por código (`habilidadesCodigo`) y deben existir; si alguna no existe responde 400. ' +
        'El contacto se guarda pero no se devuelve. Devuelve la URL del colaborador en el header Location.',
      requestBody: { required: true, content: json(ColaboradorInput) },
      responses: {
        201: { description: 'Colaborador creado', content: json(ColaboradorResponse) },
        ...errorResponses(400)
      }
    }
  },
  '/colaboradores/{id}': {
    get: {
      tags: ['Colaboradores'],
      summary: 'Obtener un colaborador por id',
      requestParams: params,
      responses: {
        200: { description: 'El colaborador', content: json(ColaboradorResponse) },
        ...errorResponses(404)
      }
    },
    put: {
      tags: ['Colaboradores'],
      summary: 'Reemplazar un colaborador',
      requestParams: params,
      requestBody: { required: true, content: json(ColaboradorInput) },
      responses: {
        200: { description: 'Colaborador actualizado', content: json(ColaboradorResponse) },
        ...errorResponses(400, 404)
      }
    },
    patch: {
      tags: ['Colaboradores'],
      summary: 'Modificar parcialmente un colaborador',
      requestParams: params,
      requestBody: { required: true, content: json(ColaboradorPatchInput) },
      responses: {
        200: { description: 'Colaborador actualizado', content: json(ColaboradorResponse) },
        ...errorResponses(400, 404)
      }
    },
    delete: {
      tags: ['Colaboradores'],
      summary: 'Eliminar un colaborador',
      requestParams: params,
      responses: {
        204: { description: 'Colaborador eliminado' },
        ...errorResponses(404)
      }
    }
  }
}
