import fs from 'fs'
import { Mensaje } from '../domains/Mensaje.js'
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnprocessableEntityError
} from '../errors/AppError.js'

const nombreVisible = (colaborador) =>
  colaborador.nombreFantasia || `${colaborador.nombre} ${colaborador.apellido}`

// Mensajería interna: los colectivos escriben a colaboradoras por un perfil de sus proyectos.
export class MensajeService {
  /** @param {ProyectoService} proyectoService solo para resolver los nombres del seed */
  constructor(mensajeRepository, colectivoService, colaboradorService, proyectoService) {
    this.mensajeRepository = mensajeRepository
    this.colectivoService = colectivoService
    this.colaboradorService = colaboradorService
    this.proyectoService = proyectoService
  }

  toDTO(mensaje) {
    return {
      id: String(mensaje.id ?? mensaje._id),
      colectivoId: String(mensaje.colectivoId),
      colaboradorId: String(mensaje.colaboradorId),
      proyectoId: String(mensaje.proyectoId),
      perfilId: String(mensaje.perfilId),
      texto: mensaje.texto,
      fecha: mensaje.fecha,
      leido: mensaje.leido
    }
  }

  findByColaboradorId(colaboradorId) {
    // findById lanza NotFoundError si la colaboradora no existe.
    return this.colaboradorService
      .findById(colaboradorId)
      .then(() => this.mensajeRepository.findByColaboradorId(colaboradorId))
      .then((mensajes) => mensajes.map((mensaje) => this.toDTO(mensaje)))
  }

  create({ colectivoId, colaboradorId, proyectoId, perfilId, texto }) {
    return Promise.all([
      // 404 si el colectivo no existe o si el proyecto no es suyo.
      this.colectivoService.getProyectoById(colectivoId, proyectoId),
      // 404 si la colaboradora no existe.
      this.colaboradorService.findById(colaboradorId)
    ]).then(([proyecto, colaborador]) => {
      if (!proyecto.perfiles.some((perfil) => perfil.id === String(perfilId))) {
        throw new BadRequestError('El perfil indicado no pertenece al proyecto')
      }
      if (!this.colaboradorService.puedeRecibirContactos(colaborador)) {
        throw new UnprocessableEntityError('El colaborador no acepta ser contactado')
      }

      const mensaje = new Mensaje({ colectivoId, colaboradorId, proyectoId, perfilId, texto })

      return this.mensajeRepository
        .create(mensaje)
        .then((mensajeCreado) => this.toDTO(mensajeCreado))
    })
  }

  seed() {
    // Los datos viven en src/repositories/seeds/mensajes.json y nombran proyecto, perfil y
    // colaboradora (los ids los genera Mongo). Pasan por create: si la destinataria no
    // acepta contacto, el seed falla igual que la API.
    return fs.promises
      .readFile(new URL('../repositories/seeds/mensajes.json', import.meta.url), 'utf8')
      .then((contenido) => {
        const mensajes = JSON.parse(contenido)

        return Promise.all([
          this.proyectoService.findAll(),
          this.colaboradorService.findAll()
        ]).then(([proyectos, colaboradores]) => {
          // Se resuelven los nombres antes del reset: si falta alguno, no se borra nada.
          const envios = mensajes.map((m) => {
            const proyecto = proyectos.find((p) => p.titulo === m.proyecto)
            const perfil = proyecto?.perfiles.find((p) => p.descripcion === m.perfil)
            const colaborador = colaboradores.find((c) => nombreVisible(c) === m.colaborador)
            if (!proyecto || !perfil || !colaborador) {
              throw new Error(
                `El seed de mensajes nombra algo que no existe: '${m.proyecto}' / '${m.perfil}' / '${m.colaborador}'.`
              )
            }
            return {
              colectivoId: proyecto.colectivoId,
              proyectoId: proyecto.id,
              perfilId: perfil.id,
              colaboradorId: colaborador.id,
              texto: m.texto
            }
          })

          return this.mensajeRepository
            .reset()
            .then(() => Promise.all(envios.map((envio) => this.create(envio))))
        })
      })
  }

  marcarComoLeido(id, colaboradorId) {
    return this.mensajeRepository.findById(id).then((mensaje) => {
      if (!mensaje) {
        throw new NotFoundError(`No se encontró un mensaje con el id '${id}'.`)
      }
      if (String(mensaje.colaboradorId) !== String(colaboradorId)) {
        throw new ForbiddenError(
          'Solo el colaborador destinatario puede marcar el mensaje como leído'
        )
      }

      mensaje.marcarComoLeido()
      return this.mensajeRepository
        .save(mensaje)
        .then((mensajeGuardado) => this.toDTO(mensajeGuardado))
    })
  }
}
