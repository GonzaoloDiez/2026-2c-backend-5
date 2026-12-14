import { Colaboracion } from '../../src/domains/Colaboracion.js'
import { DomainError } from '../../src/errors/DomainError.js'

const ID_PERFIL = 'perfil-1'

describe('Colaboracion - creacion', () => {
  let proyecto
  let colaborador

  beforeEach(() => {
    proyecto = {
      id: '3',
      titulo: 'Proyecto de prueba'
    }

    colaborador = {
      id: '2',
      nombre: 'Colaborador de prueba'
    }
  })

  describe('Casos validos', () => {
    test('Crea una colaboracion con proyecto, colaborador y perfil', () => {
      const colaboracion = new Colaboracion(proyecto, colaborador, ID_PERFIL)

      expect(colaboracion.proyecto).toBe(proyecto)
      expect(colaboracion.colaborador).toBe(colaborador)
      expect(colaboracion.perfilId).toBe(ID_PERFIL)

      expect(colaboracion.proyecto.id).toBe('3')
      expect(colaboracion.colaborador.id).toBe('2')

      expect(colaboracion.id).toBeNull()
      expect(colaboracion.anonima).toBe(false)
      expect(colaboracion.fecha).toBeInstanceOf(Date)
    })

    test('Crea una colaboracion con una fecha determinada', () => {
      const fecha = new Date('2026-09-30')

      const colaboracion = new Colaboracion(proyecto, colaborador, ID_PERFIL, fecha)

      expect(colaboracion).toEqual({
        id: null,
        proyecto: proyecto,
        colaborador: colaborador,
        perfilId: ID_PERFIL,
        fecha: fecha,
        anonima: false
      })
    })

    test('Guarda los objetos completos de proyecto y colaborador', () => {
      const colaboracion = new Colaboracion(proyecto, colaborador, ID_PERFIL)

      expect(colaboracion.proyecto).toEqual({
        id: '3',
        titulo: 'Proyecto de prueba'
      })

      expect(colaboracion.colaborador).toEqual({
        id: '2',
        nombre: 'Colaborador de prueba'
      })
    })
  })

  test('rechaza una colaboración sin perfil', () => {
    expect(() => new Colaboracion(proyecto, colaborador)).toThrow(DomainError)
    expect(() => new Colaboracion(proyecto, colaborador, '')).toThrow(
      'La colaboración tiene que indicar el perfil al que se anota'
    )
  })

  test('permite crear una colaboración anónima', () => {
    const colaboracion = new Colaboracion(proyecto, colaborador, ID_PERFIL, new Date(), true)

    expect(colaboracion.anonima).toBe(true)
    expect(colaboracion.esAnonima()).toBe(true)
  })

  test('rechaza un valor no booleano para anonima', () => {
    expect(() => new Colaboracion(proyecto, colaborador, ID_PERFIL, new Date(), 'si')).toThrow(
      'El campo anonima debe ser booleano'
    )
  })
})
