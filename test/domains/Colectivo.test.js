import { Colectivo } from '../../src/domains/Colectivo.js'
import { TipoColectivo } from '../../src/domains/enums/TipoColectivo.js'
import { DomainError } from '../../src/errors/DomainError.js'

describe('Colectivo - creación', () => {
  describe('Casos válidos', () => {
    test('crea un colectivo con todos los datos', () => {
      const colectivo = new Colectivo(
        'Furgoneta',
        'Colectivo de arte urbano y muralismo',
        { tipo: 'CIUDAD_BARRIO', texto: 'La Plata' },
        TipoColectivo.ASOCIACION_BARRIAL
      )

      expect(colectivo).toEqual({
        id: null,
        proyectos: [],
        nombre: 'Furgoneta',
        descripcion: 'Colectivo de arte urbano y muralismo',
        ubicacion: {
          tipo: 'CIUDAD_BARRIO',
          texto: 'La Plata'
        },
        tipo: TipoColectivo.ASOCIACION_BARRIAL
      })
    })

    test('Crea un colectivo sin ubicación (es opcional)', () => {
      const colectivo = new Colectivo(
        'Furgoneta',
        'Colectivo de arte urbano y muralismo',
        null,
        TipoColectivo.ASOCIACION_BARRIAL
      )

      expect(colectivo).toEqual({
        id: null,
        proyectos: [],
        nombre: 'Furgoneta',
        descripcion: 'Colectivo de arte urbano y muralismo',
        ubicacion: null,
        tipo: TipoColectivo.ASOCIACION_BARRIAL
      })
    })

    test('Crea un colectivo con ubicación de tipo PROVINCIA y conserva la provincia', () => {
      const colectivo = new Colectivo(
        'Furgoneta',
        'Colectivo de arte urbano y muralismo',
        { tipo: 'PROVINCIA', texto: 'Córdoba' },
        TipoColectivo.ASOCIACION_BARRIAL
      )

      expect(colectivo.ubicacion).toEqual({
        tipo: 'PROVINCIA',
        texto: 'Córdoba'
      })
    })
  })

  describe('Validación de nombre', () => {
    test('Rechaza un colectivo sin nombre', () => {
      expect(
        () =>
          new Colectivo(
            '',
            'Colectivo de arte urbano y muralismo',
            { tipo: 'CIUDAD_BARRIO', texto: 'La Plata' },
            TipoColectivo.ASOCIACION_BARRIAL
          )
      ).toThrow('El nombre no puede estar vacío')
    })

    test('Rechaza un nombre en blanco con un DomainError', () => {
      expect(
        () =>
          new Colectivo(
            '   ',
            'Colectivo de arte urbano y muralismo',
            { tipo: 'CIUDAD_BARRIO', texto: 'La Plata' },
            TipoColectivo.ASOCIACION_BARRIAL
          )
      ).toThrow(DomainError)
    })
  })

  describe('Validación de ubicación', () => {
    test('Rechaza una provincia que no existe con un DomainError', () => {
      expect(
        () =>
          new Colectivo(
            'Furgoneta',
            'Colectivo de arte urbano y muralismo',
            { tipo: 'PROVINCIA', texto: 'Narnia' },
            TipoColectivo.ASOCIACION_BARRIAL
          )
      ).toThrow(DomainError)
    })
  })

  describe('Validación de descripción', () => {
    test('Rechaza un colectivo sin descripción', () => {
      expect(
        () =>
          new Colectivo(
            'Furgoneta',
            '',
            { tipo: 'CIUDAD_BARRIO', texto: 'La Plata' },
            TipoColectivo.ASOCIACION_BARRIAL
          )
      ).toThrow('La descripcion no puede estar vacía')
    })
  })

  describe('Validación de tipo', () => {
    test('rechaza un colectivo sin tipo', () => {
      expect(
        () =>
          new Colectivo(
            'Furgoneta',
            'Colectivo de arte urbano y muralismo',
            { tipo: 'CIUDAD_BARRIO', texto: 'La Plata' },
            null
          )
      ).toThrow('El tipo no puede estar vacío')
    })

    test('Rechaza un colectivo con un tipo no válido', () => {
      expect(
        () =>
          new Colectivo(
            'Furgoneta',
            'Colectivo de arte urbano y muralismo',
            { tipo: 'CIUDAD_BARRIO', texto: 'La Plata' },
            'NO_VALIDO'
          )
      ).toThrow(
        `Tipo de colectivo inválido: NO_VALIDO. Permitidos: ${Object.values(TipoColectivo).join(', ')}`
      )
    })
  })
})
