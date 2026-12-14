import { Proyecto } from '../../src/domains/Proyecto.js'
import { Perfil } from '../../src/domains/Perfil.js'
import { Habilidad } from '../../src/domains/Habilidad.js'
import { Colaborador } from '../../src/domains/Colaborador.js'
import { Compromiso } from '../../src/domains/Compromiso.js'
import { DomainError } from '../../src/errors/DomainError.js'
import { EstadoProyecto } from '../../src/domains/enums/EstadoProyecto.js'
import { ModalidadColaboracion } from '../../src/domains/enums/ModalidadColaboracion.js'
import { UnidadCompromiso } from '../../src/domains/enums/UnidadCompromiso.js'

const ID_COLECTIVO = '6ad8225da2a9578fa099d1cf'

describe('Proyecto - dominio', () => {
  let habilidadJs
  let habilidadReact
  let habilidadPython
  let perfilFrontend
  let perfilDatos
  let proyecto

  const nuevoPerfil = (descripcion, habilidadesRequeridas, habilidadesOpcionales = []) =>
    new Perfil({
      descripcion,
      habilidadesRequeridas,
      habilidadesOpcionales,
      tipoCompromiso: new Compromiso(10, UnidadCompromiso.HORAS_SEMANALES),
      modalidadesColaboracion: [ModalidadColaboracion.GRATUITA]
    })

  beforeEach(() => {
    habilidadJs = new Habilidad({ titulo: 'JavaScript', descripcion: 'Lenguaje de programación' })
    habilidadReact = new Habilidad({ titulo: 'Desarrollo Web React', descripcion: 'Frontend con React' })
    habilidadPython = new Habilidad({ titulo: 'Python', descripcion: 'Lenguaje de programación' })

    // Los perfiles guardados tienen el id que les asigna Mongo.
    perfilFrontend = nuevoPerfil('Frontend del sitio', [habilidadJs, habilidadReact])
    perfilFrontend.id = 'perfil-front'
    perfilDatos = nuevoPerfil('Procesamiento de datos', [habilidadPython])
    perfilDatos.id = 'perfil-datos'

    proyecto = new Proyecto(
      'Sitio web del comedor',
      'Desarrollo del sitio institucional del comedor comunitario',
      ID_COLECTIVO,
      [perfilFrontend, perfilDatos]
    )
  })

  describe('Creación', () => {
    test('crea un proyecto con todos los datos', () => {
      expect(proyecto).toEqual({
        titulo: 'Sitio web del comedor',
        descripcion: 'Desarrollo del sitio institucional del comedor comunitario',
        colectivo: ID_COLECTIVO,
        perfiles: [perfilFrontend, perfilDatos],
        estado: EstadoProyecto.VIGENTE
      })
    })

    test('se crea sin perfiles si no se indican', () => {
      const sinPerfiles = new Proyecto('Mural digital', 'Galería online', ID_COLECTIVO)

      expect(sinPerfiles.perfiles).toEqual([])
    })

    test('se crea en estado VIGENTE por defecto', () => {
      expect(proyecto.estado).toBe(EstadoProyecto.VIGENTE)
      expect(proyecto.finalizado()).toBe(false)
    })

    test('permite crear un proyecto con un estado determinado', () => {
      const suspendido = new Proyecto('Mural digital', 'Galería online', ID_COLECTIVO, [], EstadoProyecto.SUSPENDIDO)

      expect(suspendido.estado).toBe(EstadoProyecto.SUSPENDIDO)
    })
  })

  // La anotación es a un perfil: se valida contra ese perfil, no contra cualquiera.
  describe('Validación de colaboración', () => {
    test('acepta a un colaborador que tiene todas las habilidades requeridas del perfil', () => {
      const colaborador = new Colaborador({
        nombreFantasia: 'The Foo',
        habilidades: [habilidadJs, habilidadReact]
      })

      expect(proyecto.validarColaboracion(colaborador, 'perfil-front')).toBe(true)
    })

    test('rechaza al que es apto para otro perfil pero no para el elegido', () => {
      const colaborador = new Colaborador({
        nombreFantasia: 'The Foo',
        habilidades: [habilidadPython]
      })

      expect(proyecto.validarColaboracion(colaborador, 'perfil-datos')).toBe(true)
      expect(proyecto.validarColaboracion(colaborador, 'perfil-front')).toBe(false)
    })

    test('rechaza a un colaborador que tiene solo parte de las requeridas', () => {
      const colaborador = new Colaborador({
        nombreFantasia: 'The Foo',
        habilidades: [habilidadReact]
      })

      expect(proyecto.validarColaboracion(colaborador, 'perfil-front')).toBe(false)
    })

    test('rechaza a un colaborador sin habilidades', () => {
      const colaborador = new Colaborador({ nombreFantasia: 'The Foo' })

      expect(proyecto.validarColaboracion(colaborador, 'perfil-datos')).toBe(false)
    })

    test('lanza DomainError si el perfil no es del proyecto', () => {
      const colaborador = new Colaborador({
        nombreFantasia: 'The Foo',
        habilidades: [habilidadJs]
      })

      expect(() => proyecto.validarColaboracion(colaborador, 'perfil-ajeno')).toThrow(DomainError)
    })

    test('compara las habilidades por código y no por referencia', () => {
      const otraInstanciaPython = new Habilidad({ titulo: 'python', descripcion: 'Otra descripción' })
      const colaborador = new Colaborador({
        nombreFantasia: 'The Foo',
        habilidades: [otraInstanciaPython]
      })

      expect(proyecto.validarColaboracion(colaborador, 'perfil-datos')).toBe(true)
    })

    test('lanza DomainError si el proyecto está finalizado', () => {
      const colaborador = new Colaborador({
        nombreFantasia: 'The Foo',
        habilidades: [habilidadPython]
      })
      proyecto.finalizar()

      expect(() => proyecto.validarColaboracion(colaborador, 'perfil-datos')).toThrow(DomainError)
    })
  })

  describe('Perfiles aptos para una colaboradora', () => {
    test('devuelve solo los perfiles de los que tiene todas las requeridas', () => {
      const colaborador = new Colaborador({
        nombreFantasia: 'The Foo',
        habilidades: [habilidadPython, habilidadReact]
      })

      expect(proyecto.perfilesAptosPara(colaborador)).toEqual([perfilDatos])
    })

    test('devuelve una lista vacía si el proyecto no tiene perfiles', () => {
      const sinPerfiles = new Proyecto('Proyecto abierto', 'Sin perfiles', ID_COLECTIVO)
      const colaborador = new Colaborador({
        nombreFantasia: 'The Foo',
        habilidades: [habilidadJs]
      })

      expect(sinPerfiles.perfilesAptosPara(colaborador)).toEqual([])
    })

    test('el perfil cuenta cuántas de sus opcionales tiene la colaboradora', () => {
      const perfil = nuevoPerfil('Backend', [habilidadJs], [habilidadPython, habilidadReact])
      const conUna = new Colaborador({
        nombreFantasia: 'Una',
        habilidades: [habilidadJs, habilidadPython]
      })
      const conNinguna = new Colaborador({ nombreFantasia: 'Ninguna', habilidades: [habilidadJs] })

      expect(perfil.coincidenciasOpcionales(conUna)).toBe(1)
      expect(perfil.coincidenciasOpcionales(conNinguna)).toBe(0)
    })
  })

  describe('Finalización', () => {
    test('finalizar cambia el estado a FINALIZADO', () => {
      proyecto.finalizar()

      expect(proyecto.estado).toBe(EstadoProyecto.FINALIZADO)
      expect(proyecto.finalizado()).toBe(true)
    })

    test('finalizado devuelve false si el proyecto está suspendido', () => {
      const suspendido = new Proyecto('Mural digital', 'Galería online', ID_COLECTIVO, [], EstadoProyecto.SUSPENDIDO)

      expect(suspendido.finalizado()).toBe(false)
    })

    test('finalizar un proyecto ya finalizado mantiene el estado', () => {
      proyecto.finalizar()
      proyecto.finalizar()

      expect(proyecto.finalizado()).toBe(true)
    })

    test('finalizar no modifica el resto de los datos del proyecto', () => {
      proyecto.finalizar()

      expect(proyecto.titulo).toBe('Sitio web del comedor')
      expect(proyecto.perfiles).toEqual([perfilFrontend, perfilDatos])
    })
  })

  describe('Perfiles', () => {
    test('getPerfil busca por id comparando como texto', () => {
      expect(proyecto.getPerfil('perfil-datos')).toBe(perfilDatos)
    })

    test('getPerfil acepta perfiles guardados que solo tienen _id', () => {
      const guardado = { _id: { toString: () => '6ad8225da2a9578fa099d1aa' } }
      proyecto.perfiles.push(guardado)

      expect(proyecto.getPerfil('6ad8225da2a9578fa099d1aa')).toBe(guardado)
    })

    test('getPerfil devuelve undefined si no existe', () => {
      expect(proyecto.getPerfil('no-existe')).toBeUndefined()
    })

    test('agregarPerfil lo suma al final y lo devuelve', () => {
      const nuevo = nuevoPerfil('Backend', [habilidadJs])

      expect(proyecto.agregarPerfil(nuevo)).toBe(nuevo)
      expect(proyecto.perfiles).toHaveLength(3)
    })

    test('reemplazarPerfil actualiza los datos y conserva el id', () => {
      const reemplazo = nuevoPerfil('Frontend renovado', [habilidadReact], [habilidadJs])

      const actualizado = proyecto.reemplazarPerfil('perfil-front', reemplazo)

      expect(actualizado.id).toBe('perfil-front')
      expect(actualizado.descripcion).toBe('Frontend renovado')
      expect(actualizado.habilidadesRequeridas).toEqual([habilidadReact])
      expect(actualizado.habilidadesOpcionales).toEqual([habilidadJs])
    })

    test('reemplazarPerfil devuelve undefined si el perfil no existe', () => {
      expect(proyecto.reemplazarPerfil('no-existe', perfilDatos)).toBeUndefined()
    })

    test('quitarPerfil lo saca de la lista y lo devuelve', () => {
      expect(proyecto.quitarPerfil('perfil-front')).toBe(perfilFrontend)
      expect(proyecto.perfiles).toEqual([perfilDatos])
    })

    test('quitarPerfil devuelve undefined y no cambia nada si no existe', () => {
      expect(proyecto.quitarPerfil('no-existe')).toBeUndefined()
      expect(proyecto.perfiles).toHaveLength(2)
    })
  })
})
