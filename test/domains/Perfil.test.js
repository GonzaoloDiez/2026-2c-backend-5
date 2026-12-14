import { Perfil } from '../../src/domains/Perfil.js'
import { Habilidad } from '../../src/domains/Habilidad.js'
import { Colaborador } from '../../src/domains/Colaborador.js'
import { Compromiso } from '../../src/domains/Compromiso.js'
import { DomainError } from '../../src/errors/DomainError.js'
import { ModalidadColaboracion } from '../../src/domains/enums/ModalidadColaboracion.js'
import { UnidadCompromiso } from '../../src/domains/enums/UnidadCompromiso.js'

describe('Perfil - dominio', () => {
  let habilidadNode
  let habilidadSql
  let habilidadReact
  let datos

  beforeEach(() => {
    habilidadNode = new Habilidad({ titulo: 'Node.js Backend', descripcion: 'APIs con Node' })
    habilidadSql = new Habilidad({ titulo: 'Base de Datos SQL', descripcion: 'Bases relacionales' })
    habilidadReact = new Habilidad({ titulo: 'Desarrollo Web React', descripcion: 'Frontend' })

    datos = {
      descripcion: '  Backend de la API  ',
      habilidadesRequeridas: [habilidadNode, habilidadSql],
      habilidadesOpcionales: [habilidadReact],
      tipoCompromiso: new Compromiso(40, UnidadCompromiso.HORAS_TOTALES),
      modalidadesColaboracion: [ModalidadColaboracion.GRATUITA, ModalidadColaboracion.INCENTIVO]
    }
  })

  describe('Creación', () => {
    test('crea un perfil con sus datos y normaliza la descripción', () => {
      const perfil = new Perfil(datos)

      expect(perfil.descripcion).toBe('Backend de la API')
      expect(perfil.habilidadesRequeridas).toEqual([habilidadNode, habilidadSql])
      expect(perfil.habilidadesOpcionales).toEqual([habilidadReact])
      expect(perfil.tipoCompromiso).toEqual({ cantidad: 40, tipo: UnidadCompromiso.HORAS_TOTALES })
      expect(perfil.modalidadesColaboracion).toEqual([
        ModalidadColaboracion.GRATUITA,
        ModalidadColaboracion.INCENTIVO
      ])
    })

    test('las habilidades opcionales son optativas', () => {
      delete datos.habilidadesOpcionales

      expect(new Perfil(datos).habilidadesOpcionales).toEqual([])
    })

    test('rechaza una descripción vacía', () => {
      expect(() => new Perfil({ ...datos, descripcion: '   ' })).toThrow(DomainError)
    })

    test('rechaza un perfil sin habilidades requeridas', () => {
      expect(() => new Perfil({ ...datos, habilidadesRequeridas: [] })).toThrow(DomainError)
    })

    test('rechaza un perfil sin modalidades de colaboración', () => {
      expect(() => new Perfil({ ...datos, modalidadesColaboracion: [] })).toThrow(DomainError)
    })
  })

  describe('esApto', () => {
    test('acepta a quien tiene todas las habilidades requeridas', () => {
      const colaborador = new Colaborador({
        nombreFantasia: 'Byte',
        habilidades: [habilidadSql, habilidadNode]
      })

      expect(new Perfil(datos).esApto(colaborador)).toBe(true)
    })

    test('rechaza a quien le falta alguna requerida', () => {
      const colaborador = new Colaborador({
        nombreFantasia: 'Byte',
        habilidades: [habilidadNode]
      })

      expect(new Perfil(datos).esApto(colaborador)).toBe(false)
    })

    test('las opcionales no son necesarias ni alcanzan por sí solas', () => {
      const soloOpcional = new Colaborador({
        nombreFantasia: 'Byte',
        habilidades: [habilidadReact]
      })

      expect(new Perfil(datos).esApto(soloOpcional)).toBe(false)
    })
  })
})
