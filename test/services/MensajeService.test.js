import { beforeEach, describe, expect, jest, test } from '@jest/globals'
import fs from 'fs'
import { MensajeService } from '../../src/services/MensajeService.js'
import { ColaboradorService } from '../../src/services/ColaboradorService.js'
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnprocessableEntityError
} from '../../src/errors/AppError.js'

const IDS = {
  colectivo: '507f1f77bcf86cd799439011',
  otroColectivo: '507f1f77bcf86cd799439016',
  colaborador: '507f1f77bcf86cd799439012',
  proyecto: '507f1f77bcf86cd799439013',
  perfil: '507f1f77bcf86cd799439014',
  mensaje: '507f1f77bcf86cd799439015'
}

const datosMensaje = () => ({
  colectivoId: IDS.colectivo,
  colaboradorId: IDS.colaborador,
  proyectoId: IDS.proyecto,
  perfilId: IDS.perfil,
  texto: '¿Te interesa participar?'
})

let mensajeRepository
let colectivoService
let colaboradorService
let colaborador
let service

beforeEach(() => {
  colaborador = { id: IDS.colaborador, aceptaContacto: true }

  mensajeRepository = {
    create: jest.fn().mockImplementation((mensaje) =>
      Promise.resolve({ ...mensaje, _id: IDS.mensaje })
    ),
    findById: jest.fn().mockResolvedValue(null),
    findByColaboradorId: jest.fn().mockResolvedValue([]),
    save: jest.fn().mockImplementation((mensaje) => Promise.resolve(mensaje))
  }
  // Los services devuelven DTOs y lanzan NotFoundError si no encuentran lo pedido.
  colectivoService = {
    getProyectoById: jest.fn().mockResolvedValue({
      id: IDS.proyecto,
      colectivoId: IDS.colectivo,
      perfiles: [{ id: IDS.perfil }]
    })
  }
  colaboradorService = {
    findById: jest.fn().mockImplementation(() => Promise.resolve(colaborador)),
    // La regla real del consentimiento.
    puedeRecibirContactos: ColaboradorService.prototype.puedeRecibirContactos
  }

  service = new MensajeService(mensajeRepository, colectivoService, colaboradorService)
})

describe('MensajeService - create', () => {
  test('crea el mensaje cuando el proyecto es del colectivo, el perfil es del proyecto y la colaboradora acepta contacto', () => {
    return service.create(datosMensaje()).then((mensaje) => {
      expect(colectivoService.getProyectoById).toHaveBeenCalledWith(IDS.colectivo, IDS.proyecto)
      expect(colaboradorService.findById).toHaveBeenCalledWith(IDS.colaborador)
      expect(mensajeRepository.create).toHaveBeenCalledTimes(1)
      expect(mensaje).toEqual(
        expect.objectContaining({
          id: IDS.mensaje,
          colaboradorId: IDS.colaborador,
          perfilId: IDS.perfil,
          texto: '¿Te interesa participar?',
          leido: false
        })
      )
    })
  })

  test('no crea el mensaje si el colectivo no existe o el proyecto no es suyo', () => {
    colectivoService.getProyectoById.mockRejectedValue(new NotFoundError('Proyecto no pertenece a este colectivo'))

    return expect(service.create(datosMensaje()))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(mensajeRepository.create).not.toHaveBeenCalled()
      })
  })

  test('no crea el mensaje si la colaboradora no existe', () => {
    colaboradorService.findById.mockRejectedValue(new NotFoundError('No se encontró un colaborador'))

    return expect(service.create(datosMensaje()))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(mensajeRepository.create).not.toHaveBeenCalled()
      })
  })

  test('no crea el mensaje si el perfil no es del proyecto', () => {
    return expect(service.create({ ...datosMensaje(), perfilId: IDS.otroColectivo }))
      .rejects.toThrow(BadRequestError)
      .then(() => {
        expect(mensajeRepository.create).not.toHaveBeenCalled()
      })
  })

  test('no crea el mensaje si la colaboradora no acepta ser contactada', () => {
    colaborador.aceptaContacto = false

    return expect(service.create(datosMensaje()))
      .rejects.toThrow(UnprocessableEntityError)
      .then(() => {
        expect(mensajeRepository.create).not.toHaveBeenCalled()
      })
  })
})

describe('MensajeService - bandeja', () => {
  test('devuelve los mensajes de una colaboradora existente', () => {
    const mensaje = {
      _id: IDS.mensaje,
      ...datosMensaje(),
      fecha: new Date('2026-10-22'),
      leido: false
    }
    mensajeRepository.findByColaboradorId.mockResolvedValue([mensaje])

    return service.findByColaboradorId(IDS.colaborador).then((mensajes) => {
      expect(mensajeRepository.findByColaboradorId).toHaveBeenCalledWith(IDS.colaborador)
      expect(mensajes).toHaveLength(1)
      expect(mensajes[0].id).toBe(IDS.mensaje)
    })
  })

  test('lanza NotFoundError si la colaboradora no existe', () => {
    colaboradorService.findById.mockRejectedValue(new NotFoundError('No se encontró un colaborador'))

    return expect(service.findByColaboradorId(IDS.colaborador))
      .rejects.toThrow(NotFoundError)
      .then(() => {
        expect(mensajeRepository.findByColaboradorId).not.toHaveBeenCalled()
      })
  })

  test('marca como leído un mensaje de su destinataria', () => {
    const mensaje = {
      _id: IDS.mensaje,
      ...datosMensaje(),
      leido: false,
      marcarComoLeido() {
        this.leido = true
      }
    }
    mensajeRepository.findById.mockResolvedValue(mensaje)

    return service.marcarComoLeido(IDS.mensaje, IDS.colaborador).then(() => {
      expect(mensaje.leido).toBe(true)
      expect(mensajeRepository.save).toHaveBeenCalledWith(mensaje)
    })
  })

  test('no permite que otra persona marque el mensaje como leído', () => {
    mensajeRepository.findById.mockResolvedValue({
      _id: IDS.mensaje,
      colaboradorId: IDS.colaborador
    })

    return expect(service.marcarComoLeido(IDS.mensaje, IDS.otroColectivo)).rejects.toThrow(
      ForbiddenError
    )
  })

  test('lanza NotFoundError si el mensaje no existe', () => {
    return expect(service.marcarComoLeido(IDS.mensaje, IDS.colaborador)).rejects.toThrow(
      NotFoundError
    )
  })
})

describe('MensajeService - seed', () => {
  // El seed lee src/repositories/seeds/mensajes.json: el test usa el mismo archivo.
  const seed = JSON.parse(
    fs.readFileSync(new URL('../../src/repositories/seeds/mensajes.json', import.meta.url), 'utf8')
  )
  let proyectoService

  beforeEach(() => {
    mensajeRepository.reset = jest.fn().mockResolvedValue({})
    colaboradorService.findAll = jest.fn().mockResolvedValue(
      seed.map((m) => ({ id: IDS.colaborador, nombreFantasia: m.colaborador, aceptaContacto: true }))
    )
    proyectoService = {
      findAll: jest.fn().mockResolvedValue(
        seed.map((m) => ({
          id: IDS.proyecto,
          titulo: m.proyecto,
          colectivoId: IDS.colectivo,
          perfiles: [{ id: IDS.perfil, descripcion: m.perfil }]
        }))
      )
    }
    service = new MensajeService(
      mensajeRepository,
      colectivoService,
      colaboradorService,
      proyectoService
    )
  })

  test('borra los mensajes y envía los del seed pasando por las reglas de la API', () => {
    return service.seed().then((mensajes) => {
      expect(mensajeRepository.reset).toHaveBeenCalled()
      expect(mensajeRepository.create).toHaveBeenCalledTimes(seed.length)
      expect(mensajes).toHaveLength(seed.length)
      expect(mensajes[0].texto).toBe(seed[0].texto)
    })
  })

  test('no borra nada si el seed nombra a alguien que no existe', () => {
    colaboradorService.findAll.mockResolvedValue([])

    return expect(service.seed())
      .rejects.toThrow('El seed de mensajes nombra algo que no existe')
      .then(() => {
        expect(mensajeRepository.reset).not.toHaveBeenCalled()
      })
  })

  test('falla si una destinataria del seed no acepta contacto', () => {
    colaborador.aceptaContacto = false

    return expect(service.seed()).rejects.toThrow(UnprocessableEntityError)
  })
})
