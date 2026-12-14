import { GeoInformationApiService } from '../../src/services/GeoInformationApiService.js'
import { GeoInformationSnapshot } from '../../src/snapshots/GeoInformationSnapshot.js'
import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals'

let snapshot
let service

beforeEach(() => {
  snapshot = new GeoInformationSnapshot()
  service = new GeoInformationApiService(snapshot)
})

afterEach(() => {
  jest.restoreAllMocks()
  delete global.fetch
})

describe('GeoInformationApiService - lectura del snapshot', () => {
  test('el snapshot arranca vacío', () => {
    expect(service.getProvinces()).toBeNull()
    expect(service.getLocations()).toBeNull()
    expect(service.getProvincesTree()).toBeNull()
  })

  test('getProvinces lee las provincias del snapshot', () => {
    snapshot.provinces = ['prov']
    expect(service.getProvinces()).toEqual(['prov'])
  })

  test('getLocations lee las localidades del snapshot', () => {
    snapshot.locations = ['loc']
    expect(service.getLocations()).toEqual(['loc'])
  })

  test('getProvincesTree lee el árbol de provincias del snapshot', () => {
    snapshot.provincesTree = ['tree']
    expect(service.getProvincesTree()).toEqual(['tree'])
  })
})

describe('GeoInformationApiService - consumo de la API', () => {
  test('getApiProvinces guarda en el snapshot y devuelve los datos', () => {
    const datos = [{ id: '02', nombre: 'CABA' }]
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(datos)
    })

    return service.getApiProvinces().then((resultado) => {
      expect(global.fetch).toHaveBeenCalledTimes(1)
      expect(snapshot.provinces).toEqual(datos)
      expect(resultado).toEqual(datos)
    })
  })

  test('reintenta hasta 3 veces y luego propaga el error', () => {
    jest.spyOn(console, 'log').mockImplementation(() => {})
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 })

    return service.getApiData('/provinces').then(
      () => {
        throw new Error('no debería resolver')
      },
      (error) => {
        expect(error.message).toBe('Error HTTP: 500')
        expect(global.fetch).toHaveBeenCalledTimes(3)
      }
    )
  })
})
