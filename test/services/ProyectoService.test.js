import { ProyectoService } from '../../src/services/ProyectoService.js'
import { Proyecto } from '../../src/domains/Proyecto.js'
import { Perfil } from '../../src/domains/Perfil.js'
import { Habilidad } from '../../src/domains/Habilidad.js'
import { Compromiso } from '../../src/domains/Compromiso.js'
import { Colaborador } from '../../src/domains/Colaborador.js'
import { EstadoProyecto } from '../../src/domains/enums/EstadoProyecto.js'
import { BadRequestError, NotFoundError } from '../../src/errors/AppError.js'
import { jest, describe, test, expect, beforeEach } from '@jest/globals'
import fs from 'fs'

// El seed lee src/repositories/seeds/*.json: el test usa los mismos archivos para saber qué esperar.
const leerSeed = (archivo) =>
  JSON.parse(
    fs.readFileSync(new URL(`../../src/repositories/seeds/${archivo}`, import.meta.url), 'utf8')
  )

const ID_PROYECTO = '6ad8225da2a9578fa099d1aa'
const ID_INEXISTENTE = '6ad8225da2a9578fa099d1ff'
const ID_FURGONETA = '6ad8225da2a9578fa099d1cf'

let proyectoRepositoryMock
let colectivoRepositoryMock
let service
let existente

beforeEach(() => {
  const perfil = new Perfil({
    descripcion: 'Frontend del sitio',
    habilidadesRequeridas: [new Habilidad({ titulo: 'Desarrollo Web React', descripcion: 'React' })],
    tipoCompromiso: new Compromiso(10, 'HORAS_SEMANALES'),
    modalidadesColaboracion: ['GRATUITA']
  })
  perfil.id = 'perfil-1'

  existente = new Proyecto('Sitio institucional', 'Pagina web', ID_FURGONETA, [perfil])
  existente.id = ID_PROYECTO

  // El repositorio trabaja con Mongo: todos sus métodos devuelven promesas.
  proyectoRepositoryMock = {
    reset: jest.fn().mockResolvedValue({ deletedCount: 0 }),
    findAll: jest.fn().mockResolvedValue([existente]),
    findById: jest
      .fn()
      .mockImplementation((id) => Promise.resolve(id === ID_PROYECTO ? existente : null)),
    findByColectivoId: jest.fn().mockResolvedValue([existente]),
    create: jest.fn().mockImplementation((p) => {
      p.id = 'nuevo'
      return Promise.resolve(p)
    }),
    save: jest.fn().mockImplementation((p) => Promise.resolve(p)),
    delete: jest
      .fn()
      .mockImplementation((id) => Promise.resolve(id === ID_PROYECTO ? existente : null))
  }
  colectivoRepositoryMock = {
    findAll: jest.fn().mockResolvedValue([{ id: ID_FURGONETA, nombre: 'Furgoneta' }])
  }

  service = new ProyectoService(proyectoRepositoryMock, colectivoRepositoryMock)
})

describe('ProyectoService - lecturas', () => {
  test('findAll devuelve los proyectos como DTO, con sus perfiles', () => {
    return service.findAll().then((proyectos) => {
      expect(proyectos).toEqual([
        {
          id: ID_PROYECTO,
          titulo: 'Sitio institucional',
          descripcion: 'Pagina web',
          colectivoId: ID_FURGONETA,
          perfiles: [
            {
              id: 'perfil-1',
              descripcion: 'Frontend del sitio',
              habilidadesRequeridas: [
                { codigo: 'desarrollo_web_react', titulo: 'Desarrollo Web React' }
              ],
              habilidadesOpcionales: [],
              tipoCompromiso: { cantidad: 10, tipo: 'HORAS_SEMANALES' },
              modalidadesColaboracion: ['GRATUITA']
            }
          ],
          estado: EstadoProyecto.VIGENTE
        }
      ])
    })
  })

  test('findById devuelve el DTO del proyecto si existe', () => {
    return service.findById(ID_PROYECTO).then((proyecto) => {
      expect(proyecto.id).toBe(ID_PROYECTO)
      expect(proyecto.titulo).toBe('Sitio institucional')
    })
  })

  test('findById lanza NotFoundError si el proyecto no existe', () => {
    return expect(service.findById(ID_INEXISTENTE)).rejects.toThrow(NotFoundError)
  })

  test('findByColectivoId delega en el repositorio y devuelve DTOs', () => {
    return service.findByColectivoId(ID_FURGONETA).then((proyectos) => {
      expect(proyectoRepositoryMock.findByColectivoId).toHaveBeenCalledWith(ID_FURGONETA)
      expect(proyectos.map((p) => p.id)).toEqual([ID_PROYECTO])
    })
  })
})

describe('ProyectoService - create', () => {
  test('crea un proyecto VIGENTE, sin perfiles, del colectivo indicado', () => {
    const datos = { titulo: 'Nuevo', descripcion: 'Desc', colectivoId: ID_FURGONETA }

    return service.create(datos).then((proyecto) => {
      expect(proyectoRepositoryMock.create).toHaveBeenCalledWith(expect.any(Proyecto))
      expect(proyecto).toEqual({
        id: 'nuevo',
        titulo: 'Nuevo',
        descripcion: 'Desc',
        colectivoId: ID_FURGONETA,
        perfiles: [],
        estado: EstadoProyecto.VIGENTE
      })
    })
  })
})

describe('ProyectoService - update', () => {
  test('cambia título y descripción y conserva estado y perfiles', () => {
    return service
      .update(ID_PROYECTO, { titulo: 'Nuevo título', descripcion: 'Nueva desc' })
      .then((proyecto) => {
        expect(proyectoRepositoryMock.save).toHaveBeenCalledWith(existente)
        expect(proyecto.titulo).toBe('Nuevo título')
        expect(proyecto.descripcion).toBe('Nueva desc')
        expect(proyecto.estado).toBe(EstadoProyecto.VIGENTE)
        expect(proyecto.perfiles).toHaveLength(1)
      })
  })

  test('no reabre ni modifica un proyecto finalizado', () => {
    existente.finalizar()

    return expect(service.update(ID_PROYECTO, { titulo: 'X', descripcion: 'Y' }))
      .rejects.toThrow(BadRequestError)
      .then(() => {
        expect(proyectoRepositoryMock.save).not.toHaveBeenCalled()
        expect(existente.estado).toBe(EstadoProyecto.FINALIZADO)
      })
  })

  test('lanza NotFoundError si el proyecto no existe', () => {
    return expect(service.update(ID_INEXISTENTE, { titulo: 'X', descripcion: 'Y' }))
      .rejects.toThrow(NotFoundError)
  })
})

describe('ProyectoService - delete', () => {
  test('da de baja el proyecto existente', () => {
    return service.delete(ID_PROYECTO).then(() => {
      expect(proyectoRepositoryMock.delete).toHaveBeenCalledWith(ID_PROYECTO)
    })
  })

  test('lanza NotFoundError si el proyecto no existe', () => {
    return expect(service.delete(ID_INEXISTENTE)).rejects.toThrow(NotFoundError)
  })
})

describe('ProyectoService - finalizarProyecto', () => {
  test('finaliza un proyecto vigente y lo guarda', () => {
    return service.finalizarProyecto(ID_PROYECTO).then((proyecto) => {
      expect(proyecto.estado).toBe(EstadoProyecto.FINALIZADO)
      expect(proyectoRepositoryMock.save).toHaveBeenCalledWith(existente)
    })
  })

  test('lanza NotFoundError si el proyecto no existe', () => {
    return expect(service.finalizarProyecto(ID_INEXISTENTE)).rejects.toThrow(NotFoundError)
  })

  test('lanza BadRequestError si ya está finalizado', () => {
    existente.finalizar()

    return expect(service.finalizarProyecto(ID_PROYECTO)).rejects.toThrow(BadRequestError)
  })
})

describe('ProyectoService - seed', () => {
  test('resetea y crea los proyectos del JSON con el id de su colectivo', () => {
    // Un colectivo guardado por cada uno del seed de colectivos, con un id inventado.
    const colectivos = leerSeed('colectivos.json').map((c, i) => ({
      id: `colectivo-${i}`,
      nombre: c.nombre
    }))
    colectivoRepositoryMock.findAll.mockResolvedValue(colectivos)
    const idDe = (nombre) => colectivos.find((c) => c.nombre === nombre).id
    const proyectosSeed = leerSeed('proyectos.json')

    return service.seed().then((proyectos) => {
      expect(proyectoRepositoryMock.reset).toHaveBeenCalledTimes(1)
      expect(proyectoRepositoryMock.create).toHaveBeenCalledTimes(proyectosSeed.length)
      expect(proyectos.map((p) => p.colectivoId)).toEqual(
        proyectosSeed.map((p) => idDe(p.colectivo))
      )
      // Los perfiles los carga PerfilService.seed después.
      expect(proyectos.every((p) => p.perfiles.length === 0)).toBe(true)
    })
  })

  test('si el JSON nombra un colectivo que no existe, falla sin borrar nada', () => {
    colectivoRepositoryMock.findAll.mockResolvedValue([])

    return expect(service.seed())
      .rejects.toThrow('nombra un colectivo que no existe')
      .then(() => {
        expect(proyectoRepositoryMock.reset).not.toHaveBeenCalled()
      })
  })
})

describe('ProyectoService - buscarParaColaborador', () => {
  const ID_COLABORADORA = '6ad8225da2a9578fa099d1b1'
  const YA_COLABORA = '6ad8225da2a9578fa099d1a9'

  const habilidad = (codigo) => ({ codigo, titulo: codigo })
  const nuevoPerfil = (id, requeridas, opcionales = []) =>
    Object.assign(
      new Perfil({
        descripcion: id,
        habilidadesRequeridas: requeridas.map(habilidad),
        habilidadesOpcionales: opcionales.map(habilidad),
        tipoCompromiso: new Compromiso(10, 'HORAS_SEMANALES'),
        modalidadesColaboracion: ['GRATUITA']
      }),
      { id }
    )
  const nuevoProyecto = (id, titulo, perfiles) =>
    Object.assign(new Proyecto(titulo, 'Pagina web', ID_FURGONETA, perfiles), { id })

  let colaboradorRepositoryMock
  let colaboracionRepositoryMock
  let busqueda

  beforeEach(() => {
    const colaboradora = new Colaborador({
      nombreFantasia: 'Dami',
      habilidades: [habilidad('desarrollo_web_react'), habilidad('python')]
    })
    colaboradorRepositoryMock = {
      findById: jest
        .fn()
        .mockImplementation((id) => Promise.resolve(id === ID_COLABORADORA ? colaboradora : null))
    }
    colaboracionRepositoryMock = {
      findProyectoIdsByColaborador: jest.fn().mockResolvedValue([YA_COLABORA])
    }
    // El repositorio prefiltra por alguna habilidad; la regla exacta la aplica el dominio.
    proyectoRepositoryMock.buscarParaHabilidades = jest.fn().mockResolvedValue([
      nuevoProyecto('sitio', 'Sitio institucional', [nuevoPerfil('perfil-1', ['desarrollo_web_react'])]),
      nuevoProyecto('mapa', 'Mapa de murales', [
        nuevoPerfil('perfil-2', ['desarrollo_web_react'], ['python']),
        nuevoPerfil('perfil-3', ['node_js_backend'])
      ]),
      nuevoProyecto('api', 'API de gestión', [nuevoPerfil('perfil-4', ['node_js_backend'])])
    ])
    busqueda = new ProyectoService(
      proyectoRepositoryMock,
      colectivoRepositoryMock,
      colaboradorRepositoryMock,
      colaboracionRepositoryMock
    )
  })

  test('busca por las habilidades de la colaboradora y excluye los proyectos donde ya colabora', () => {
    return busqueda.buscarParaColaborador({ colaboradorId: ID_COLABORADORA }).then(() => {
      expect(proyectoRepositoryMock.buscarParaHabilidades).toHaveBeenCalledWith({
        habilidades: ['desarrollo_web_react', 'python'],
        excluirIds: [YA_COLABORA]
      })
    })
  })

  test('devuelve solo los perfiles para los que es apta, con sus coincidencias en opcionales', () => {
    return busqueda.buscarParaColaborador({ colaboradorId: ID_COLABORADORA }).then((proyectos) => {
      expect(proyectos.map((p) => p.id)).not.toContain('api')
      const mapa = proyectos.find((p) => p.id === 'mapa')
      expect(mapa).toEqual(
        expect.objectContaining({ titulo: 'Mapa de murales', colectivoId: ID_FURGONETA })
      )
      expect(mapa.perfilesQueEncajan).toEqual([
        expect.objectContaining({ id: 'perfil-2', coincidenciasOpcionales: 1 })
      ])
    })
  })

  test('ordena primero los proyectos con más coincidencias en opcionales', () => {
    return busqueda.buscarParaColaborador({ colaboradorId: ID_COLABORADORA }).then((proyectos) => {
      expect(proyectos.map((p) => p.id)).toEqual(['mapa', 'sitio'])
    })
  })

  test('lanza NotFoundError si la colaboradora no existe', () => {
    return expect(
      busqueda.buscarParaColaborador({ colaboradorId: ID_INEXISTENTE })
    ).rejects.toThrow(NotFoundError)
  })
})
