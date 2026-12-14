import { z } from 'zod'
import {
  RegistroColectivoSchema,
  RegistroColaboradorSchema,
  LoginSchema
} from '../../schemas/AuthSchema.js'
import { Rol } from '../../domains/enums/Rol.js'
import { ObjectIdSchema } from '../components/params.docs.js'
import { errorResponses } from '../components/errors.docs.js'
import { conToken } from '../components/seguridad.docs.js'
import { ColectivoResponse } from './colectivos.docs.js'
import { ColaboradorResponse } from './colaboradores.docs.js'

const json = (schema) => ({ 'application/json': { schema } })

// Antes se importaba desde acá; ahora vive en components/seguridad.docs.js.
export { conToken }

// El registro es la única forma de dar de alta colectivos y colaboradoras
// (ya no existen POST /colectivos ni POST /colaboradores).
const location = (ruta) =>
  z.object({
    Location: z.string().meta({
      description: 'URL del recurso creado',
      example: `/${ruta}/66f0c0ffee0000000000abcd`
    })
  })

const credenciales = { email: 'contacto@manosabiertas.org', password: 'una-clave-segura' }

// 1) Cuerpos de request.
const RegistroColectivoInput = RegistroColectivoSchema.meta({
  id: 'RegistroColectivoInput',
  description: 'Los datos del colectivo más el email y la contraseña (8 a 72 caracteres) de la cuenta.',
  example: {
    ...credenciales,
    nombre: 'Fundación Manos Abiertas',
    descripcion: 'Acompañamiento a comedores barriales',
    ubicacion: { tipo: 'PROVINCIA', texto: 'Buenos Aires' },
    tipo: 'FUNDACION'
  }
})

const RegistroColaboradorInput = RegistroColaboradorSchema.meta({
  id: 'RegistroColaboradorInput',
  description:
    'Los datos de la colaboradora más el email y la contraseña (8 a 72 caracteres) de la cuenta. ' +
    'El email de la cuenta es independiente del mail de contacto.',
  example: {
    email: 'lucia@example.com',
    password: 'una-clave-segura',
    nombreFantasia: 'lu_datos',
    presentacion: 'Analista de datos',
    contacto: { mail: 'lucia@codigoavoluntad.org' },
    aceptaContacto: true,
    habilidadesCodigo: ['analisis_de_datos']
  }
})

const LoginInput = LoginSchema.meta({ id: 'LoginInput', example: credenciales })

// 2) Respuestas: coinciden con AuthService.toDTO y sesionDe.
const UsuarioResponse = z
  .object({
    id: ObjectIdSchema,
    email: z.email(),
    rol: z.enum(Object.values(Rol)),
    colectivoId: ObjectIdSchema.nullable().meta({ description: 'Solo en cuentas COLECTIVO' }),
    colaboradorId: ObjectIdSchema.nullable().meta({ description: 'Solo en cuentas COLABORADOR' })
  })
  .meta({
    id: 'Usuario',
    example: {
      id: '66f0c0ffee0000000000aaaa',
      email: 'contacto@manosabiertas.org',
      rol: 'COLECTIVO',
      colectivoId: '66f0c0ffee0000000000abcd',
      colaboradorId: null
    }
  })

const TokenSchema = z.string().meta({
  description: 'JWT. Se manda en cada pedido privado como header Authorization: Bearer <token>'
})

const SesionResponse = z
  .object({ token: TokenSchema, usuario: UsuarioResponse })
  .meta({ id: 'Sesion' })

// 3) Rutas.
export const authPaths = {
  '/auth/registro/colectivo': {
    post: {
      tags: ['Autenticación'],
      summary: 'Registrar un colectivo y su cuenta',
      description:
        'Única forma de dar de alta un colectivo. Crea el colectivo y la cuenta con la que se administra ' +
        '(una sola por colectivo) y devuelve el token: queda con la sesión iniciada.\n\n' +
        '- La ubicación se valida contra las provincias y localidades en caché; si no existe responde 400.\n' +
        '- Si ya hay un colectivo con ese nombre o una cuenta con ese email responde 409.\n' +
        '- Devuelve la URL del colectivo en el header Location.',
      requestBody: { required: true, content: json(RegistroColectivoInput) },
      responses: {
        201: {
          description: 'Colectivo y cuenta creados',
          headers: location('colectivos'),
          content: json(
            SesionResponse.extend({
              colectivo: ColectivoResponse
            }).meta({ id: 'SesionColectivo' })
          )
        },
        ...errorResponses(400, 409)
      }
    }
  },
  '/auth/registro/colaborador': {
    post: {
      tags: ['Autenticación'],
      summary: 'Registrar una colaboradora y su cuenta',
      description:
        'Única forma de dar de alta una colaboradora. Crea la colaboradora y su cuenta y devuelve el token: ' +
        'queda con la sesión iniciada.\n\n' +
        '- Debe identificarse con al menos uno de: nombreFantasia, urlPerfilGit, o nombre y apellido juntos.\n' +
        '- Las habilidades se envían por código (`habilidadesCodigo`) y deben existir; si alguna no existe responde 400.\n' +
        '- El contacto se guarda pero no se devuelve en la respuesta (se consulta con `GET /colaboradores/{id}` y el token).\n' +
        '- Si ya hay una cuenta con ese email responde 409.\n' +
        '- Se le avisa por notificación qué perfiles abiertos coinciden con sus habilidades.\n' +
        '- Devuelve la URL de la colaboradora en el header Location.',
      requestBody: { required: true, content: json(RegistroColaboradorInput) },
      responses: {
        201: {
          description: 'Colaboradora y cuenta creadas',
          headers: location('colaboradores'),
          content: json(
            SesionResponse.extend({
              colaborador: ColaboradorResponse
            }).meta({ id: 'SesionColaborador' })
          )
        },
        ...errorResponses(400, 409)
      }
    }
  },
  '/auth/login': {
    post: {
      tags: ['Autenticación'],
      summary: 'Iniciar sesión',
      description:
        'Si el email no existe o la contraseña no coincide responde el mismo 401. ' +
        'Una cuenta cuyo colectivo o colaboradora fue dado de baja tampoco puede iniciar sesión.',
      requestBody: { required: true, content: json(LoginInput) },
      responses: {
        200: { description: 'Sesión iniciada', content: json(SesionResponse) },
        ...errorResponses(400, 401)
      }
    }
  },
  '/auth/me': {
    get: {
      tags: ['Autenticación'],
      summary: 'Cuenta de la sesión actual',
      description: 'Para que el front recupere la sesión al recargar. Cerrar sesión es descartar el token.',
      security: conToken,
      responses: {
        200: { description: 'La cuenta del token', content: json(UsuarioResponse) },
        ...errorResponses(401)
      }
    }
  }
}
