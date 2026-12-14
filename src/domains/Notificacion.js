import { DomainError } from '../errors/DomainError.js'

// A quién va dirigida una notificación: una colaboradora o un colectivo.
export const Destinatario = Object.freeze({
  COLABORADOR: 'COLABORADOR',
  COLECTIVO: 'COLECTIVO'
})

// Aviso automático de la plataforma (postulaciones, cambios de estado, mensajes, proyectos nuevos).
export class Notificacion {
  constructor({ destinatarioTipo, destinatarioId, titulo, texto, referenciaPerfil, referenciaColaboradora, enlace = null, fecha = new Date(), leida = false }) {
    if (!Object.values(Destinatario).includes(destinatarioTipo)) {
      throw new DomainError(`El destinatario debe ser ${Object.values(Destinatario).join(' o ')}`)
    }
    if (!destinatarioId) throw new DomainError('El destinatario de la notificación es obligatorio')
    if (typeof titulo !== 'string' || titulo.trim() === '') {
      throw new DomainError('El título de la notificación no puede estar vacío')
    }
    this.destinatarioTipo = destinatarioTipo
    this.destinatarioId = destinatarioId
    this.titulo = titulo.trim()
    this.texto = (texto ?? '').trim()
    this.referenciaPerfil = referenciaPerfil
    this.referenciaColaboradora = referenciaColaboradora
    this.enlace = enlace
    this.fecha = fecha
    this.leida = leida
  }

  // `quien`: { tipo, id } de quien la quiere marcar. Solo su destinatario puede.
  esDe({ tipo, id }) {
    return this.destinatarioTipo === tipo && String(this.destinatarioId) === String(id)
  }

  marcarComoLeida() {
    this.leida = true
  }
}
