import {
  leerPaginacion,
  armarPagina,
  paginarLista,
  paginarConsulta,
  paginaVacia
} from '../../src/utils/paginacion.js'
import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals'

describe('leerPaginacion', () => {
  let limiteOriginal

  beforeEach(() => {
    limiteOriginal = process.env.PAGINATION_LIMIT
    process.env.PAGINATION_LIMIT = '20'
  })

  afterEach(() => {
    if (limiteOriginal === undefined) {
      delete process.env.PAGINATION_LIMIT
    } else {
      process.env.PAGINATION_LIMIT = limiteOriginal
    }
  })

  test('sin parámetros va la página 1 con el máximo', () => {
    expect(leerPaginacion({})).toEqual({ page: 1, limit: 20 })
  })

  test('respeta page y limit válidos', () => {
    expect(leerPaginacion({ page: '3', limit: '5' })).toEqual({ page: 3, limit: 5 })
  })

  test.each([
    [{ page: '0', limit: '5' }, { page: 1, limit: 5 }],
    [{ page: '-2', limit: '500' }, { page: 1, limit: 20 }],
    [{ page: 'abc', limit: 'xyz' }, { page: 1, limit: 20 }],
    [{ page: '2.7', limit: '7' }, { page: 2, limit: 7 }],
    [{ limit: '0' }, { page: 1, limit: 20 }]
  ])('corrige valores inválidos: %j -> %j', (query, esperado) => {
    expect(leerPaginacion(query)).toEqual(esperado)
  })

  test('sin PAGINATION_LIMIT, el máximo es 10', () => {
    delete process.env.PAGINATION_LIMIT

    expect(leerPaginacion({ limit: '50' })).toEqual({ page: 1, limit: 10 })
  })
})

describe('armarPagina y paginarLista', () => {
  test('armarPagina calcula la cantidad de páginas', () => {
    expect(armarPagina(['a', 'b'], 5, { page: 1, limit: 2 })).toEqual({
      items: ['a', 'b'],
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3
    })
  })

  test('paginarLista corta la página pedida de una lista en memoria', () => {
    const lista = ['a', 'b', 'c', 'd', 'e']

    expect(paginarLista(lista, { page: 2, limit: 2 }).items).toEqual(['c', 'd'])
    expect(paginarLista(lista, { page: 3, limit: 2 }).items).toEqual(['e'])
    expect(paginarLista(lista, { page: 4, limit: 2 })).toEqual({
      items: [],
      page: 4,
      limit: 2,
      total: 5,
      totalPages: 3
    })
  })
})

describe('paginarConsulta', () => {
  // Imita una consulta de Mongoose: skip y limit se encadenan y se resuelve al esperarla.
  const consultaFalsa = (documentos, total) => {
    const consulta = {
      model: { countDocuments: jest.fn().mockResolvedValue(total) },
      getFilter: jest.fn().mockReturnValue({ eliminado: { $ne: true } }),
      skip: jest.fn(() => consulta),
      limit: jest.fn(() => Promise.resolve(documentos))
    }
    return consulta
  }

  test('saltea las páginas anteriores y cuenta con el mismo filtro de la consulta', () => {
    const consulta = consultaFalsa(['c', 'd'], 5)

    return paginarConsulta(consulta, { page: 2, limit: 2 }).then((resultado) => {
      expect(consulta.skip).toHaveBeenCalledWith(2)
      expect(consulta.limit).toHaveBeenCalledWith(2)
      expect(consulta.model.countDocuments).toHaveBeenCalledWith({ eliminado: { $ne: true } })
      expect(resultado).toEqual({ items: ['c', 'd'], total: 5 })
    })
  })

  test('paginaVacia no consulta nada', () => {
    return paginaVacia().then((resultado) => {
      expect(resultado).toEqual({ items: [], total: 0 })
    })
  })
})
