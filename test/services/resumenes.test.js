import { colectivoResumen, proyectoResumen, colaboradorResumen } from '../../src/services/resumenes.js'
import { describe, test, expect } from '@jest/globals'

describe('Resúmenes de entidades relacionadas', () => {
  test('el del colectivo trae lo que muestran las tarjetas', () => {
    const colectivo = {
      _id: 'c1',
      nombre: 'Furgoneta',
      descripcion: 'Arte urbano',
      ubicacion: { tipo: 'CIUDAD_BARRIO', texto: 'La Plata' },
      tipo: 'ASOCIACION_BARRIAL',
      eliminado: false
    }

    expect(colectivoResumen(colectivo)).toEqual({
      id: 'c1',
      nombre: 'Furgoneta',
      descripcion: 'Arte urbano',
      ubicacion: { tipo: 'CIUDAD_BARRIO', texto: 'La Plata' },
      tipo: 'ASOCIACION_BARRIAL'
    })
  })

  test('el de la colaboradora no incluye el contacto', () => {
    const colaboradora = { _id: 'a1', nombreFantasia: 'Dami', contacto: { mail: 'dami@x.org' } }

    expect(colaboradorResumen(colaboradora)).toEqual({
      id: 'a1',
      nombreFantasia: 'Dami',
      nombre: null,
      apellido: null,
      urlPerfilGit: null
    })
  })

  test('el del proyecto trae id y título', () => {
    expect(proyectoResumen({ _id: 'p1', titulo: 'Mapa de murales', estado: 'VIGENTE' })).toEqual({
      id: 'p1',
      titulo: 'Mapa de murales'
    })
  })

  // Sin populate, o si la entidad fue dada de baja (el match del populate la deja en null).
  test('sin la entidad, el resumen es null', () => {
    expect(colectivoResumen(null)).toBeNull()
    expect(colaboradorResumen(undefined)).toBeNull()
    expect(proyectoResumen(null)).toBeNull()
  })
})
