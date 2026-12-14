import { FiltroService } from '../../src/services/FiltroService.js'
import { HabilidadService } from '../../src/services/HabilidadService.js'
import { ColectivoService } from '../../src/services/ColectivoService.js'
import { jest, describe, test, expect } from '@jest/globals'

describe('FiltroService - opciones de los filtros de proyectos', () => {
  test('junta el catálogo de habilidades y las ubicaciones distintas en una sola respuesta', () => {
    const habilidadService = { catalogo: jest.fn().mockResolvedValue([{ codigo: 'react', titulo: 'React' }]) }
    const colectivoService = { ubicacionesDistintas: jest.fn().mockResolvedValue([{ tipo: 'CABA', texto: 'CABA' }]) }

    return new FiltroService(habilidadService, colectivoService).opcionesDeProyectos().then((opciones) => {
      expect(opciones).toEqual({
        habilidades: [{ codigo: 'react', titulo: 'React' }],
        ubicaciones: [{ tipo: 'CABA', texto: 'CABA' }]
      })
    })
  })

  test('si falla una de las dos consultas, falla la respuesta', () => {
    const habilidadService = { catalogo: jest.fn().mockRejectedValue(new Error('sin base')) }
    const colectivoService = { ubicacionesDistintas: jest.fn().mockResolvedValue([]) }

    return expect(new FiltroService(habilidadService, colectivoService).opcionesDeProyectos()).rejects.toThrow('sin base')
  })
})

describe('Métodos que usan los filtros', () => {
  test('HabilidadService.catalogo devuelve solo código y título', () => {
    const repositorio = {
      findCatalogo: jest.fn().mockResolvedValue([{ _id: 'h1', codigo: 'react', titulo: 'React', descripcion: 'x' }])
    }

    return new HabilidadService(repositorio).catalogo().then((habilidades) => {
      expect(habilidades).toEqual([{ codigo: 'react', titulo: 'React' }])
    })
  })

  test('ColectivoService.ubicacionesDistintas delega en el repositorio (las agrupa la base)', () => {
    const ubicaciones = [{ tipo: 'CIUDAD_BARRIO', texto: 'La Plata' }]
    const repositorio = { findUbicacionesDistintas: jest.fn().mockResolvedValue(ubicaciones) }

    return new ColectivoService(repositorio, null, null, null).ubicacionesDistintas().then((resultado) => {
      expect(resultado).toBe(ubicaciones)
      expect(repositorio.findUbicacionesDistintas).toHaveBeenCalledTimes(1)
    })
  })
})
