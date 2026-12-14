import { z } from 'zod'

// Datos de la API externa de provincias y localidades, servidos desde la caché en memoria
// (GeoInformationCache, se refresca cada 2 horas). Se documentan los campos principales.
const Centroide = z.object({ lat: z.number(), lon: z.number() })
const Referencia = z.object({ id: z.string(), nombre: z.string() })

const Provincia = z
  .object({ id: z.string(), nombre: z.string(), centroide: Centroide })
  .meta({
    id: 'Provincia',
    example: {
      id: '02',
      nombre: 'Ciudad Autónoma de Buenos Aires',
      centroide: { lat: -34.61, lon: -58.44 }
    }
  })
const Localidad = z
  .looseObject({
    id: z.string(),
    nombre: z.string(),
    categoria: z.string(),
    centroide: Centroide,
    provincia: Referencia,
    departamento: Referencia.nullish(),
    municipio: Referencia.nullish()
  })
  .meta({ id: 'Localidad' })
const ProvinciaConLocalidades = Provincia.extend({ locations: z.array(Localidad) }).meta({
  id: 'ProvinciaConLocalidades'
})

const sinCache = 'Devuelve null si la caché todavía no terminó la primera descarga.'
const json = (schema) => ({ 'application/json': { schema } })

export const geoinformationPaths = {
  '/geoinformation/provinces': {
    get: {
      tags: ['Geoinformación'],
      summary: 'Listar provincias',
      description: sinCache,
      responses: {
        200: { description: 'Provincias', content: json(z.array(Provincia).nullable()) }
      }
    }
  },
  '/geoinformation/locations': {
    get: {
      tags: ['Geoinformación'],
      summary: 'Listar localidades',
      description: sinCache,
      responses: {
        200: { description: 'Localidades', content: json(z.array(Localidad).nullable()) }
      }
    }
  },
  '/geoinformation/provinces-tree': {
    get: {
      tags: ['Geoinformación'],
      summary: 'Provincias con sus localidades',
      description: sinCache,
      responses: {
        200: {
          description: 'Provincias con sus localidades',
          content: json(z.array(ProvinciaConLocalidades).nullable())
        }
      }
    }
  }
}
