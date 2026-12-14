import { ColectivoService } from '../../src/services/ColectivoService.js'
import { Colectivo } from '../../src/domains/Colectivo.js'
import { ConflictError, NotFoundError } from '../../src/errors/AppError.js'
import { DomainError } from '../../src/errors/DomainError.js'
import { jest, describe, test, expect, beforeEach } from '@jest/globals'
import fs from 'fs'

// El seed lee src/repositories/seeds/colectivos.json: el test usa el mismo archivo para saber qué esperar.
const colectivosSeed = JSON.parse(
  fs.readFileSync(new URL('../../src/repositories/seeds/colectivos.json', import.meta.url), 'utf8')
)

const UBICACION = { tipo: 'CIUDAD_BARRIO', texto: 'La Plata' }
const ID_FURGONETA = '6ad8225da2a9578fa099d1cf'
const ID_INEXISTENTE = '6ad8225da2a9578fa099d1ff'

// Error que devuelve Mongo cuando se viola el índice unique de `nombre`.
const errorClaveDuplicada = () =>
  Object.assign(new Error('E11000 duplicate key error'), { code: 11000 })

let colectivoRepositoryMock
let proyectoServiceMock
let perfilServiceMock
let service
let furgoneta

beforeEach(() => {
  furgoneta = new Colectivo(
    'Furgoneta',
    'Arte urbano',
    UBICACION,
    'ASOCIACION_BARRIAL'
  )
  furgoneta.id = ID_FURGONETA

  // El repositorio trabaja con Mongo: todos sus métodos devuelven promesas.
  colectivoRepositoryMock = {
    reset: jest.fn().mockResolvedValue({ deletedCount: 0 }),
    findAll: jest.fn().mockResolvedValue([furgoneta]),
    findById: jest
      .fn()
      .mockImplementation((id) =>
        Promise.resolve(id === ID_FURGONETA ? furgoneta : null)
      ),
    create: jest.fn().mockImplementation((c) => Promise.resolve(c)),
    save: jest.fn().mockImplementation((c) => Promise.resolve(c)),
    update: jest
      .fn()
      .mockImplementation((id, c) =>
        Promise.resolve(id === ID_FURGONETA ? c : null)
      ),
    delete: jest
      .fn()
      .mockImplementation((id) =>
        Promise.resolve(id === ID_FURGONETA ? furgoneta : null)
      )
  }

  // ProyectoService devuelve promesas con DTOs.
  proyectoServiceMock = {
    findByColectivoId: jest.fn().mockResolvedValue([]),
    findById: jest.fn(),
    create: jest
      .fn()
      .mockImplementation((d) => Promise.resolve({ id: 10, ...d })),
    update: jest
      .fn()
      .mockImplementation((id, d) => Promise.resolve({ id, ...d })),
    finalizarProyecto: jest
      .fn()
      .mockResolvedValue({ id: 5, estado: 'FINALIZADO' }),
    delete: jest.fn().mockResolvedValue(undefined)
  }

  // PerfilService también devuelve promesas con DTOs.
  perfilServiceMock = {
    findAll: jest.fn().mockResolvedValue([{ id: 'perfil-1' }]),
    findById: jest.fn().mockResolvedValue({ id: 'perfil-1' }),
    create: jest.fn().mockImplementation((proyectoId, d) => Promise.resolve({ id: 'perfil-2', ...d })),
    update: jest.fn().mockImplementation((proyectoId, perfilId, d) => Promise.resolve({ id: perfilId, ...d })),
    patch: jest.fn().mockImplementation((proyectoId, perfilId, d) => Promise.resolve({ id: perfilId, ...d })),
    delete: jest.fn().mockResolvedValue(undefined)
  }

  service = new ColectivoService(colectivoRepositoryMock, proyectoServiceMock, perfilServiceMock)
})

describe('ColectivoService - CRUD', () => {
  test('findAll devuelve los colectivos como DTO', () => {
    return service.findAll().then((colectivos) => {
      expect(colectivoRepositoryMock.findAll).toHaveBeenCalledTimes(1)
      expect(colectivos).toEqual([
        {
          id: ID_FURGONETA,
          nombre: 'Furgoneta',
          descripcion: 'Arte urbano',
          ubicacion: UBICACION,
          tipo: 'ASOCIACION_BARRIAL'
        }
      ])
    })
  })

  test('findById devuelve el DTO del colectivo', () => {
    return service.findById(ID_FURGONETA).then((colectivo) => {
      expect(colectivo.id).toBe(ID_FURGONETA)
      expect(colectivo.nombre).toBe('Furgoneta')
      expect(colectivo).not.toHaveProperty('proyectos')
    })
  })

  test('findById lanza NotFoundError si el colectivo no existe', () => {
    return expect(service.findById(ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    )
  })

  test('create guarda un colectivo nuevo y devuelve el DTO', () => {
    return service.create('Nuevo', 'desc', UBICACION, 'ONG').then((creado) => {
      expect(colectivoRepositoryMock.create).toHaveBeenCalledWith(
        expect.any(Colectivo)
      )
      expect(creado.nombre).toBe('Nuevo')
      expect(creado.tipo).toBe('ONG')
    })
  })

  test('create lanza ConflictError si Mongo informa un nombre duplicado', () => {
    colectivoRepositoryMock.create.mockRejectedValue(errorClaveDuplicada())

    return expect(
      service.create('Furgoneta', 'x', UBICACION, 'ONG')
    ).rejects.toThrow(ConflictError)
  })

  test('create lanza DomainError y no guarda si el nombre está en blanco', () => {
    expect(() => service.create('   ', 'x', UBICACION, 'ONG')).toThrow(
      DomainError
    )
    expect(colectivoRepositoryMock.create).not.toHaveBeenCalled()
  })

  test('update reemplaza el colectivo y devuelve el DTO', () => {
    return service
      .update(ID_FURGONETA, 'Furgoneta', 'nueva desc', UBICACION, 'ONG')
      .then((actualizado) => {
        expect(colectivoRepositoryMock.update).toHaveBeenCalledWith(
          ID_FURGONETA,
          expect.any(Colectivo)
        )
        expect(actualizado.descripcion).toBe('nueva desc')
      })
  })

  test('update lanza NotFoundError si el colectivo no existe', () => {
    return expect(
      service.update(ID_INEXISTENTE, 'N', 'd', UBICACION, 'ONG')
    ).rejects.toThrow(NotFoundError)
  })

  test('update lanza ConflictError si el nombre ya es de otro colectivo', () => {
    colectivoRepositoryMock.update.mockRejectedValue(errorClaveDuplicada())

    return expect(
      service.update(ID_FURGONETA, 'Raíz', 'd', UBICACION, 'ONG')
    ).rejects.toThrow(ConflictError)
  })

  test('patch aplica solo los cambios indicados', () => {
    return service
      .patch(ID_FURGONETA, { descripcion: 'patcheada' })
      .then((modificado) => {
        expect(colectivoRepositoryMock.save).toHaveBeenCalledWith(furgoneta)
        expect(furgoneta.descripcion).toBe('patcheada')
        expect(furgoneta.nombre).toBe('Furgoneta')
        expect(modificado.descripcion).toBe('patcheada')
      })
  })

  test('patch lanza NotFoundError si el colectivo no existe', () => {
    return expect(service.patch(ID_INEXISTENTE, { descripcion: 'x' }))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(colectivoRepositoryMock.save).not.toHaveBeenCalled()
      })
  })

  test('patch lanza DomainError y no guarda si un cambio rompe una regla del dominio', () => {
    return expect(service.patch(ID_FURGONETA, { nombre: '   ' }))
      .rejects.toThrow(DomainError)
      .then(() => {
        expect(colectivoRepositoryMock.save).not.toHaveBeenCalled()
      })
  })

  test('delete da de baja el colectivo', () => {
    return service.delete(ID_FURGONETA).then(() => {
      expect(colectivoRepositoryMock.delete).toHaveBeenCalledWith(ID_FURGONETA)
    })
  })

  test('delete lanza NotFoundError si el colectivo no existe o ya estaba dado de baja', () => {
    return expect(service.delete(ID_INEXISTENTE)).rejects.toThrow(NotFoundError)
  })

  test('seed resetea la colección y crea los colectivos del JSON', () => {
    return service.seed().then((colectivos) => {
      expect(colectivoRepositoryMock.reset).toHaveBeenCalledTimes(1)
      expect(colectivoRepositoryMock.create).toHaveBeenCalledTimes(
        colectivosSeed.length
      )
      expect(colectivos.map((c) => c.nombre)).toEqual(
        colectivosSeed.map((c) => c.nombre)
      )
    })
  })
})

// El colectivo se busca en Mongo (promesa); los proyectos todavía viven en memoria.
describe('ColectivoService - proyectos', () => {
  test('getProyectos lanza NotFoundError si el colectivo no existe', () => {
    return expect(service.getProyectos(ID_INEXISTENTE)).rejects.toThrow(
      NotFoundError
    )
  })

  test('getProyectos devuelve los proyectos del colectivo', () => {
    const proyectos = [{ id: 1 }]
    proyectoServiceMock.findByColectivoId.mockResolvedValue(proyectos)

    return service.getProyectos(ID_FURGONETA).then((resultado) => {
      expect(resultado).toBe(proyectos)
      expect(proyectoServiceMock.findByColectivoId).toHaveBeenCalledWith(
        ID_FURGONETA
      )
    })
  })

  test('crearProyecto inyecta el colectivoId tal cual llega y delega', () => {
    return service.crearProyecto(ID_FURGONETA, { titulo: 'Nuevo' }).then(() => {
      expect(proyectoServiceMock.create).toHaveBeenCalledWith({
        titulo: 'Nuevo',
        colectivoId: ID_FURGONETA
      })
    })
  })

  test('crearProyecto lanza NotFoundError si el colectivo no existe', () => {
    return expect(service.crearProyecto(ID_INEXISTENTE, { titulo: 'X' }))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(proyectoServiceMock.create).not.toHaveBeenCalled()
      })
  })

  test('finalizarProyecto valida pertenencia y delega', () => {
    proyectoServiceMock.findById.mockResolvedValue({
      id: 5,
      colectivoId: ID_FURGONETA
    })

    return service.finalizarProyecto(ID_FURGONETA, 5).then((resultado) => {
      expect(proyectoServiceMock.finalizarProyecto).toHaveBeenCalledWith(5)
      expect(resultado.estado).toBe('FINALIZADO')
    })
  })

  test('finalizarProyecto lanza NotFoundError si el proyecto no pertenece al colectivo', () => {
    proyectoServiceMock.findById.mockResolvedValue({
      id: 5,
      colectivoId: ID_INEXISTENTE
    })

    return expect(service.finalizarProyecto(ID_FURGONETA, 5))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(proyectoServiceMock.finalizarProyecto).not.toHaveBeenCalled()
      })
  })

  test('eliminarProyecto valida pertenencia y delega', () => {
    proyectoServiceMock.findById.mockResolvedValue({
      id: 5,
      colectivoId: ID_FURGONETA
    })

    return service.eliminarProyecto(ID_FURGONETA, 5).then(() => {
      expect(proyectoServiceMock.delete).toHaveBeenCalledWith(5)
    })
  })
})

describe('ColectivoService - perfiles', () => {
  const proyectoDelColectivo = (colectivoId) =>
    proyectoServiceMock.findById.mockResolvedValue({ id: 5, colectivoId })

  test('getPerfiles valida pertenencia y delega', () => {
    proyectoDelColectivo(ID_FURGONETA)

    return service.getPerfiles(ID_FURGONETA, 5).then((perfiles) => {
      expect(perfilServiceMock.findAll).toHaveBeenCalledWith(5)
      expect(perfiles).toEqual([{ id: 'perfil-1' }])
    })
  })

  test('getPerfilById valida pertenencia y delega', () => {
    proyectoDelColectivo(ID_FURGONETA)

    return service.getPerfilById(ID_FURGONETA, 5, 'perfil-1').then(() => {
      expect(perfilServiceMock.findById).toHaveBeenCalledWith(5, 'perfil-1')
    })
  })

  test('crearPerfil, actualizarPerfil, modificarPerfil y eliminarPerfil delegan con sus datos', () => {
    proyectoDelColectivo(ID_FURGONETA)
    const datos = { descripcion: 'Backend' }

    return service
      .crearPerfil(ID_FURGONETA, 5, datos)
      .then(() => service.actualizarPerfil(ID_FURGONETA, 5, 'perfil-1', datos))
      .then(() => service.modificarPerfil(ID_FURGONETA, 5, 'perfil-1', datos))
      .then(() => service.eliminarPerfil(ID_FURGONETA, 5, 'perfil-1'))
      .then(() => {
        expect(perfilServiceMock.create).toHaveBeenCalledWith(5, datos)
        expect(perfilServiceMock.update).toHaveBeenCalledWith(5, 'perfil-1', datos)
        expect(perfilServiceMock.patch).toHaveBeenCalledWith(5, 'perfil-1', datos)
        expect(perfilServiceMock.delete).toHaveBeenCalledWith(5, 'perfil-1')
      })
  })

  // Antes el chequeo de pertenencia no se esperaba: su rechazo quedaba sin manejar y tiraba el proceso.
  test('rechaza con NotFoundError, sin delegar, si el proyecto es de otro colectivo', () => {
    proyectoDelColectivo(ID_INEXISTENTE)

    return expect(service.crearPerfil(ID_FURGONETA, 5, { descripcion: 'X' }))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(perfilServiceMock.create).not.toHaveBeenCalled()
      })
  })

  test('rechaza con NotFoundError si el colectivo no existe', () => {
    return expect(service.getPerfiles(ID_INEXISTENTE, 5))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(perfilServiceMock.findAll).not.toHaveBeenCalled()
      })
  })
})
