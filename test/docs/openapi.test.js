import { buildOpenApiDocument } from '../../src/docs/openapi.js'
import { ColectivoSchema } from '../../src/schemas/ColectivoSchema.js'
import { HabilidadSchema } from '../../src/schemas/HabilidadSchema.js'
import { ColaboradorSchema } from '../../src/schemas/ColaboradorSchema.js'
import {
  ColaboracionSchema,
  ColaboracionDateSchema
} from '../../src/schemas/ColaboracionSchema.js'
import { MensajeSchema } from '../../src/schemas/MensajeSchema.js'
import { ProyectoSchema, FinalizarProyectoSchema } from '../../src/schemas/ProyectoSchema.js'
import { PerfilSchema, PerfilPatchSchema } from '../../src/schemas/PerfilSchema.js'
import { LogroSchema, LogroPatchSchema } from '../../src/schemas/LogroSchema.js'

const METODOS = ['get', 'post', 'put', 'patch', 'delete']

const operaciones = (doc) =>
  Object.entries(doc.paths).flatMap(([ruta, item]) =>
    METODOS.filter((metodo) => item[metodo]).map((metodo) => ({
      ruta,
      metodo,
      operacion: item[metodo]
    }))
  )

describe('Documentación OpenAPI', () => {
  const doc = buildOpenApiDocument()

  it('se genera sin errores (todos los schemas son convertibles)', () => {
    expect(() => buildOpenApiDocument()).not.toThrow()
  })

  describe('cobertura de endpoints', () => {
    const esperados = {
      '/health': ['get'],
      '/colectivos': ['get', 'post'],
      '/colectivos/{id}': ['get', 'put', 'patch', 'delete'],
      '/habilidades': ['get', 'post'],
      '/habilidades/{codigo}': ['get', 'put', 'patch', 'delete'],
      '/colaboradores': ['get', 'post'],
      '/colaboradores/{id}': ['get', 'put', 'patch', 'delete'],
      '/proyectos': ['get'],
      '/proyectos/{id}': ['get'],
      '/colectivos/{colectivoId}/proyectos': ['get', 'post'],
      '/colectivos/{colectivoId}/proyectos/{proyectoId}': ['get', 'put', 'patch', 'delete'],
      '/colectivos/{colectivoId}/proyectos/{proyectoId}/perfiles': ['get', 'post'],
      '/colectivos/{colectivoId}/proyectos/{proyectoId}/perfiles/{perfilId}': ['get', 'put', 'patch', 'delete'],
      '/proyectos/{proyectoId}/perfiles': ['get'],
      '/proyectos/{proyectoId}/perfiles/{perfilId}': ['get'],
      '/colectivos/{colectivoId}/proyectos/{proyectoId}/logros': ['post'],
      '/colectivos/{colectivoId}/proyectos/{proyectoId}/logros/{logroId}': ['put', 'patch', 'delete'],
      '/proyectos/{proyectoId}/logros': ['get'],
      '/proyectos/{proyectoId}/logros/{logroId}': ['get'],
      '/colaboradores/sugeridos': ['get'],
      '/proyectos/sugeridos': ['get'],
      '/proyectos/{proyectoId}/colaboraciones': ['get', 'post'],
      '/colectivos/{colectivoId}/proyectos/{proyectoId}/colaboraciones': ['get'],
      '/colaboradores/{colaboradorId}/colaboraciones': ['get'],
      '/colaboraciones/{id}': ['get', 'patch', 'delete'],
      '/mensajes': ['post'],
      '/colaboradores/{colaboradorId}/mensajes': ['get'],
      '/mensajes/{id}/leido': ['patch'],
      '/geoinformation/provinces': ['get'],
      '/geoinformation/locations': ['get'],
      '/geoinformation/provinces-tree': ['get']
    }

    it.each(Object.entries(esperados))('documenta %s', (ruta, metodos) => {
      expect(doc.paths[ruta]).toBeDefined()
      metodos.forEach((metodo) => expect(doc.paths[ruta][metodo]).toBeDefined())
    })
  })

  describe('calidad de cada operación', () => {
    const todas = operaciones(doc)
    const etiquetas = (doc.tags ?? []).map((tag) => tag.name)

    it.each(todas.map((o) => [`${o.metodo.toUpperCase()} ${o.ruta}`, o]))(
      '%s tiene tag declarado, summary y una respuesta exitosa',
      (_nombre, { operacion }) => {
        expect(operacion.summary).toBeTruthy()
        expect(operacion.tags?.length).toBeGreaterThan(0)
        operacion.tags.forEach((tag) => expect(etiquetas).toContain(tag))

        const codigos = Object.keys(operacion.responses)
        expect(codigos.some((codigo) => codigo.startsWith('2'))).toBe(true)
      }
    )

    it.each(todas.map((o) => [`${o.metodo.toUpperCase()} ${o.ruta}`, o]))(
      '%s declara todos los parámetros de ruta de su URL',
      (_nombre, { ruta, operacion }) => {
        const enUrl = [...ruta.matchAll(/\{(\w+)\}/g)].map((m) => m[1])
        const declarados = (operacion.parameters ?? [])
          .filter((p) => p.in === 'path')
          .map((p) => p.name)
        expect(declarados.sort()).toEqual(enUrl.sort())
      }
    )

    it.each(
      todas
        .filter((o) => ['post', 'put', 'patch'].includes(o.metodo))
        .map((o) => [`${o.metodo.toUpperCase()} ${o.ruta}`, o])
    )(
      '%s documenta cuerpo de request y error 400',
      (_nombre, { operacion }) => {
        expect(operacion.requestBody).toBeDefined()
        expect(operacion.responses['400']).toBeDefined()
      }
    )

    it('las respuestas de error usan el schema común "Error"', () => {
      todas.forEach(({ operacion }) => {
        Object.entries(operacion.responses)
          .filter(([codigo]) => Number(codigo) >= 400)
          .forEach(([, respuesta]) => {
            expect(respuesta.content['application/json'].schema.$ref).toBe(
              '#/components/schemas/Error'
            )
          })
      })
    })
  })

  describe('los ejemplos respetan las validaciones reales', () => {
    const ejemplosDeEntrada = {
      ColectivoInput: ColectivoSchema,
      HabilidadInput: HabilidadSchema,
      ColaboradorInput: ColaboradorSchema,
      ColaboracionInput: ColaboracionSchema,
      ColaboracionPatchInput: ColaboracionDateSchema,
      MensajeInput: MensajeSchema,
      ProyectoInput: ProyectoSchema,
      FinalizarProyectoInput: FinalizarProyectoSchema,
      PerfilInput: PerfilSchema,
      PerfilPatchInput: PerfilPatchSchema,
      LogroInput: LogroSchema,
      LogroPatchInput: LogroPatchSchema
    }

    it.each(Object.entries(ejemplosDeEntrada))(
      'el ejemplo de %s es válido',
      (nombre, schema) => {
        const ejemplo = doc.components.schemas[nombre].example
        expect(ejemplo).toBeDefined()
        const resultado = schema.safeParse(ejemplo)
        expect(resultado.error?.issues).toBeUndefined()
        expect(resultado.success).toBe(true)
      }
    )
  })
})
