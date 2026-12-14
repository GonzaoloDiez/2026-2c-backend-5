import { ColaboracionService } from '../../src/services/ColaboracionService.js'
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError
} from '../../src/errors/AppError.js'
import { DomainError } from '../../src/errors/DomainError.js'
import { jest, describe, test, expect, beforeEach } from '@jest/globals'

const ID_PROYECTO = '6ad8225da2a9578fa099d1a1'
const ID_COLABORADOR = '6ad8225da2a9578fa099d1b1'
const ID_OTRA = '6ad8225da2a9578fa099d1b2'
const ID_COLECTIVO = '6ad8225da2a9578fa099d1c1'
const ID_OTRO_COLECTIVO = '6ad8225da2a9578fa099d1c2'
const ID_COLABORACION = '6ad8225da2a9578fa099d1d1'
const ID_PERFIL = '6ad8225da2a9578fa099d1e1'

let repository
let proyectoRepository
let colaboradorRepository
let service
let perfil
let proyecto
let colaborador
let colaboracion

const anonimaDe = (base) => ({ ...base, anonima: true, esAnonima: () => true })

beforeEach(() => {
  perfil = { id: ID_PERFIL, descripcion: 'Frontend' }
  proyecto = {
    id: ID_PROYECTO,
    titulo: 'Sitio institucional',
    colectivo: ID_COLECTIVO,
    getPerfil: jest.fn((perfilId) => (perfilId === ID_PERFIL ? perfil : undefined)),
    validarColaboracion: jest.fn().mockReturnValue(true)
  }
  colaborador = {
    id: ID_COLABORADOR,
    nombreFantasia: 'Dami',
    contacto: { mail: 'dami@x.org' }
  }
  colaboracion = {
    id: ID_COLABORACION,
    fecha: new Date('2026-10-01'),
    proyecto,
    colaborador,
    perfilId: ID_PERFIL,
    anonima: false,
    esAnonima: jest.fn().mockReturnValue(false)
  }

  repository = {
    findByProyectoId: jest.fn().mockResolvedValue([colaboracion]),
    findByColaboradorId: jest.fn().mockResolvedValue([colaboracion]),
    findById: jest.fn().mockResolvedValue(colaboracion),
    create: jest.fn().mockResolvedValue(colaboracion),
    update: jest.fn().mockResolvedValue(colaboracion),
    delete: jest.fn().mockResolvedValue(colaboracion),
    reset: jest.fn().mockResolvedValue({})
  }
  proyectoRepository = { findById: jest.fn().mockResolvedValue(proyecto) }
  colaboradorRepository = { findById: jest.fn().mockResolvedValue(colaborador) }
  service = new ColaboracionService(
    repository,
    proyectoRepository,
    colaboradorRepository
  )
})

describe('ColaboracionService - vista pública', () => {
  test('lista las colaboraciones del proyecto sin datos de contacto', () => {
    return service.findByProyectoId(ID_PROYECTO).then(([dto]) => {
      expect(dto.colaborador).toEqual({
        id: ID_COLABORADOR,
        nombreFantasia: 'Dami',
        nombre: undefined,
        apellido: undefined
      })
      expect(dto.perfilId).toBe(ID_PERFIL)
    })
  })

  test('incluye las anónimas sin indicar quién las hizo', () => {
    repository.findByProyectoId.mockResolvedValue([colaboracion, anonimaDe(colaboracion)])

    return service.findByProyectoId(ID_PROYECTO).then((resultado) => {
      expect(resultado).toHaveLength(2)
      expect(resultado[1].anonima).toBe(true)
      expect(resultado[1].colaborador).toBeNull()
    })
  })

  test('devuelve una colaboración anónima por id sin la autora', () => {
    repository.findById.mockResolvedValue(anonimaDe(colaboracion))

    return service.findById(ID_COLABORACION).then((dto) => {
      expect(dto.id).toBe(ID_COLABORACION)
      expect(dto.colaborador).toBeNull()
    })
  })

  test('el historial de una colaboradora no lista sus anónimas', () => {
    repository.findByColaboradorId.mockResolvedValue([colaboracion, anonimaDe(colaboracion)])

    return service.findByColaboradorId(ID_COLABORADOR).then((resultado) => {
      expect(repository.findByColaboradorId).toHaveBeenCalledWith(ID_COLABORADOR)
      expect(resultado).toHaveLength(1)
      expect(resultado[0].anonima).toBe(false)
    })
  })

  // Son subrecursos: si el dueño no existe es 404, no una lista vacía.
  test('lanza NotFoundError al listar las de un proyecto que no existe', () => {
    proyectoRepository.findById.mockResolvedValue(null)

    return expect(service.findByProyectoId(ID_PROYECTO))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(repository.findByProyectoId).not.toHaveBeenCalled()
      })
  })

  test('lanza NotFoundError al listar las de un colaborador que no existe', () => {
    colaboradorRepository.findById.mockResolvedValue(null)

    return expect(service.findByColaboradorId(ID_COLABORADOR))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(repository.findByColaboradorId).not.toHaveBeenCalled()
      })
  })

  test('lanza NotFoundError si la colaboración no existe', () => {
    repository.findById.mockResolvedValue(null)

    return expect(service.findById(ID_COLABORACION)).rejects.toThrow(NotFoundError)
  })
})

describe('ColaboracionService - vista del colectivo', () => {
  test('incluye el contacto de quienes se anotaron', () => {
    return service.findByProyectoDelColectivo(ID_COLECTIVO, ID_PROYECTO).then(([dto]) => {
      expect(dto.colaborador.contacto).toEqual({ mail: 'dami@x.org' })
    })
  })

  test('tampoco muestra quién hizo una anónima', () => {
    repository.findByProyectoId.mockResolvedValue([anonimaDe(colaboracion)])

    return service.findByProyectoDelColectivo(ID_COLECTIVO, ID_PROYECTO).then(([dto]) => {
      expect(dto.colaborador).toBeNull()
    })
  })

  test('lanza NotFoundError si el proyecto no es de ese colectivo', () => {
    return expect(service.findByProyectoDelColectivo(ID_OTRO_COLECTIVO, ID_PROYECTO))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(repository.findByProyectoId).not.toHaveBeenCalled()
      })
  })
})

describe('ColaboracionService - reglas para anotarse', () => {
  test('valida al colaborador contra el perfil elegido', () => {
    return service.create(ID_PROYECTO, ID_PERFIL, ID_COLABORADOR).then(() => {
      expect(proyecto.validarColaboracion).toHaveBeenCalledWith(colaborador, ID_PERFIL)
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ perfilId: ID_PERFIL, colectivo: ID_COLECTIVO, anonima: false })
      )
    })
  })

  test('crea una colaboracion anonima y no devuelve la identidad', () => {
    repository.create.mockResolvedValue(anonimaDe(colaboracion))

    return service.create(ID_PROYECTO, ID_PERFIL, ID_COLABORADOR, true).then((dto) => {
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ anonima: true })
      )
      expect(dto.colaborador).toBeNull()
    })
  })

  test('lanza NotFoundError si el proyecto no existe', () => {
    proyectoRepository.findById.mockResolvedValue(null)

    return expect(service.create(ID_PROYECTO, ID_PERFIL, ID_COLABORADOR))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(repository.create).not.toHaveBeenCalled()
      })
  })

  test('lanza NotFoundError si el colaborador no existe', () => {
    colaboradorRepository.findById.mockResolvedValue(null)

    return expect(service.create(ID_PROYECTO, ID_PERFIL, ID_COLABORADOR))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(repository.create).not.toHaveBeenCalled()
      })
  })

  test('lanza NotFoundError si el perfil no es del proyecto', () => {
    return expect(service.create(ID_PROYECTO, 'otro-perfil', ID_COLABORADOR))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(repository.create).not.toHaveBeenCalled()
      })
  })

  test('lanza BadRequestError si no es apto para el perfil', () => {
    proyecto.validarColaboracion.mockReturnValue(false)

    return expect(service.create(ID_PROYECTO, ID_PERFIL, ID_COLABORADOR))
      .rejects.toThrow(BadRequestError)
      .then(() => {
        expect(repository.create).not.toHaveBeenCalled()
      })
  })

  test('propaga el DomainError si el proyecto está cerrado', () => {
    proyecto.validarColaboracion.mockImplementation(() => {
      throw new DomainError('El proyecto está cerrado')
    })

    return expect(service.create(ID_PROYECTO, ID_PERFIL, ID_COLABORADOR))
      .rejects.toThrow(DomainError)
      .then(() => {
        expect(repository.create).not.toHaveBeenCalled()
      })
  })

  test('traduce una colaboracion repetida a ConflictError', () => {
    repository.create.mockRejectedValue(Object.assign(new Error(), { code: 11000 }))

    return expect(
      service.create(ID_PROYECTO, ID_PERFIL, ID_COLABORADOR)
    ).rejects.toThrow(ConflictError)
  })
})

describe('ColaboracionService - modificar y dar de baja', () => {
  test('la autora puede modificarla', () => {
    return service
      .update(ID_COLABORACION, { colaboradorId: ID_COLABORADOR, anonima: true })
      .then(() => {
        expect(repository.update).toHaveBeenCalledWith(ID_COLABORACION, { anonima: true })
      })
  })

  test('otra persona no puede modificarla (no puede volver pública una anónima)', () => {
    repository.findById.mockResolvedValue(anonimaDe(colaboracion))

    return expect(
      service.update(ID_COLABORACION, { colaboradorId: ID_OTRA, anonima: false })
    )
      .rejects.toThrow(ForbiddenError)
      .then(() => {
        expect(repository.update).not.toHaveBeenCalled()
      })
  })

  test('la respuesta de una anónima modificada no revela la autora', () => {
    repository.findById.mockResolvedValue(anonimaDe(colaboracion))
    repository.update.mockResolvedValue(anonimaDe(colaboracion))

    return service
      .update(ID_COLABORACION, { colaboradorId: ID_COLABORADOR, fecha: new Date() })
      .then((dto) => {
        expect(dto.colaborador).toBeNull()
      })
  })

  test('lanza NotFoundError al modificar una que no existe', () => {
    repository.findById.mockResolvedValue(null)

    return expect(
      service.update(ID_COLABORACION, { colaboradorId: ID_COLABORADOR, anonima: true })
    ).rejects.toThrow(NotFoundError)
  })

  test('elimina por id de colaboracion', () => {
    return service.delete(ID_COLABORACION).then(() => {
      expect(repository.delete).toHaveBeenCalledWith(ID_COLABORACION)
    })
  })
})
