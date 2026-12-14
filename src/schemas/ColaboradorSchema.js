import { z } from 'zod'
import { Pronombre } from '../domains/enums/Pronombre.js'

const textoOpcional = (max) =>
  z
    .string('Debe ser un texto')
    .trim()
    .max(max, `No puede superar los ${max} caracteres`)
    .transform((valor) => (valor === '' ? null : valor))
    .nullish()

const ContactoSchema = z
  .object({
    mail: z
      .string('El mail debe ser un texto')
      .trim()
      .pipe(z.email('El mail no es válido'))
      .optional(),
    numeroTelefono: z
      .string('El teléfono debe ser un texto')
      .trim()
      .regex(/^\+?[0-9\s()-]{6,20}$/, 'El número de teléfono no es válido')
      .optional()
  })
  .refine(
    (contacto) => contacto.mail || contacto.numeroTelefono,
    'El contacto necesita al menos un mail o un número de teléfono'
  )

const UrlPerfilGitSchema = z
  .string('La URL del perfil de git debe ser un texto')
  .trim()
  .pipe(
    z.url({
      protocol: /^https?$/,
      error: 'La URL del perfil de git no es válida (debe empezar con http:// o https://)'
    })
  )

const ColaboradorBaseSchema = z.object({
  nombreFantasia: textoOpcional(50),
  urlPerfilGit: z
    .union([UrlPerfilGitSchema, z.literal('').transform(() => null), z.null()])
    .optional(),
  nombre: textoOpcional(50),
  apellido: textoOpcional(50),
  pronombres: z
    .array(z.enum(Pronombre, 'El pronombre no es válido'))
    .transform((lista) => [...new Set(lista)])
    .optional(),
  presentacion: textoOpcional(500),
  contacto: ContactoSchema.nullish(),
  aceptaContacto: z.boolean('aceptaContacto debe ser true o false').optional(),
  habilidadesCodigo: z
    .array(z.string('El código de habilidad debe ser un texto').trim().min(1, 'El código de habilidad no puede estar vacío'))
    .transform((lista) => [...new Set(lista)])
    .optional()
})

const validarIdentificacion = (datos, ctx) => {
  const tieneFantasia = !!datos.nombreFantasia
  const tieneGit = !!datos.urlPerfilGit
  const tieneNombre = !!datos.nombre
  const tieneApellido = !!datos.apellido

  if (tieneFantasia || tieneGit || (tieneNombre && tieneApellido)) return

  if (tieneNombre !== tieneApellido) {
    // Mandó uno solo de los dos: señalamos cuál falta.
    ctx.addIssue({
      code: 'custom',
      path: [tieneNombre ? 'apellido' : 'nombre'],
      message: 'Nombre y apellido deben informarse juntos'
    })
    return
  }

  ctx.addIssue({
    code: 'custom',
    message:
      'El colaborador debe identificarse con al menos uno de: nombreFantasia, urlPerfilGit, o nombre y apellido'
  })
}

export const ColaboradorSchema = ColaboradorBaseSchema.superRefine(validarIdentificacion)
export const ColaboradorPatchSchema = ColaboradorBaseSchema.partial().refine(
  (cambios) => Object.keys(cambios).length > 0,
  'Indicá al menos un campo para modificar'
)
const idRequerido = (nombre) =>
  z.string(`El ${nombre} es obligatorio`).trim().min(1, `El ${nombre} es obligatorio`)

export const ColaboradoresSugeridosQuerySchema = z.object({
  colectivoId: idRequerido('colectivoId'),
  proyectoId: idRequerido('proyectoId'),
  perfilId: idRequerido('perfilId')
})
