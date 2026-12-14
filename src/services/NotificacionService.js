import { Notificacion, Destinatario } from '../domains/Notificacion.js'
import { ForbiddenError, NotFoundError } from '../errors/AppError.js'
import { armarPagina } from '../utils/paginacion.js'

const idDe = (x) => String(x?._id ?? x?.id ?? x)

function referenciaPerfil(proyecto, perfilId, descripcion) {
  if (!perfilId) return undefined
  return { proyectoId: idDe(proyecto), proyectoTitulo: proyecto.titulo, perfilId: String(perfilId), descripcion }
}

function perfilDePostulacion({ proyecto, perfilId }) {
  const perfil = proyecto.perfiles?.find((item) => idDe(item) === String(perfilId))
  return referenciaPerfil(proyecto, perfilId, perfil?.descripcion)
}

const enlaceAPostulacion = (colaboracion) =>
  `/panel/proyectos/${idDe(colaboracion.proyecto)}?pestana=postulaciones&postulacion=${idDe(colaboracion)}`

// Avisos automáticos. Los demás services llaman a estos métodos después de hacer su operación.
// Un aviso que falla no deshace la operación: se registra el error y sigue (ver `avisar`).
export class NotificacionService {
  constructor(notificacionRepository, colaboradorService, proyectoService) {
    this.notificacionRepository = notificacionRepository
    this.colaboradorService = colaboradorService
    this.proyectoService = proyectoService
  }

  toDTO(notificacion) {
    return {
      id: String(notificacion.id ?? notificacion._id),
      referenciaPerfil: notificacion.referenciaPerfil,
      referenciaColaboradora: notificacion.referenciaColaboradora,
      titulo: notificacion.titulo,
      texto: notificacion.texto,
      enlace: notificacion.enlace ?? null,
      fecha: notificacion.fecha,
      leida: notificacion.leida
    }
  }

  // Crea las notificaciones. Devuelve cuántas creó (0 si falló: el aviso no es crítico).
  avisar(lista) {
    return this.notificacionRepository
      .createMany(lista.map((datos) => new Notificacion(datos)))
      .then((creadas) => creadas.length)
      .catch((error) => {
        console.error('No se pudieron crear las notificaciones:', error.message)
        return 0
      })
  }

  // GET /colaboradores/:id/notificaciones y /colectivos/:id/notificaciones.
  // La página trae además `noLeidas`: el total sin leer (para el contador de la barra).
  findByDestinatario(tipo, id, paginacion) {
    const bandeja = tipo === Destinatario.COLECTIVO
      ? this.notificacionRepository.findBandejaColectivo(id, paginacion)
      : Promise.all([
          this.notificacionRepository.findByDestinatarioPaginated(tipo, id, paginacion),
          this.notificacionRepository.contarNoLeidas(tipo, id)
        ]).then(([pagina, noLeidas]) => ({ ...pagina, noLeidas }))
    return bandeja.then(({ items, total, noLeidas }) => ({
      ...armarPagina(items.map((n) => this.toDTO(n)), total, paginacion),
      noLeidas
    }))
  }

  // PATCH /notificaciones/:id/leida. `usuario`: el del token ({ rol, colaboradorId, colectivoId }).
  marcarComoLeida(id, usuario) {
    const quien = usuario.rol === 'COLECTIVO'
      ? { tipo: Destinatario.COLECTIVO, id: usuario.colectivoId }
      : { tipo: Destinatario.COLABORADOR, id: usuario.colaboradorId }
    return this.notificacionRepository.findById(id).then((notificacion) => {
      if (!notificacion) throw new NotFoundError(`No se encontró una notificación con el id '${id}'.`)
      if (!notificacion.esDe(quien)) throw new ForbiddenError('Solo su destinatario puede marcar la notificación')
      notificacion.marcarComoLeida()
      return this.notificacionRepository.save(notificacion).then((guardada) => this.toDTO(guardada))
    })
  }

  // EVENTOS

  // Una colaboradora se postuló: se avisa al colectivo.
  postulacionNueva(colaboracion) {
    const { proyecto } = colaboracion
    return this.avisar([{
      destinatarioTipo: Destinatario.COLECTIVO,
      destinatarioId: idDe(proyecto.colectivo),
      referenciaPerfil: perfilDePostulacion(colaboracion),
      titulo: `Nueva postulación en «${proyecto.titulo}»`,
      texto: colaboracion.anonima ? 'Una persona se postuló en forma anónima.' : 'Una colaboradora se postuló a un perfil.',
      enlace: enlaceAPostulacion(colaboracion)
    }])
  }

  // Cambió el estado de una postulación: se avisa a la otra parte.
  // `quien`: 'COLECTIVO' o 'COLABORADORA' (quien hizo el cambio).
  estadoCambiado(colaboracion, quien) {
    const { proyecto, estado } = colaboracion
    const titulo = proyecto.titulo
    const referencia = perfilDePostulacion(colaboracion)
    if (quien === 'COLABORADORA') {
      return this.avisar([{
        destinatarioTipo: Destinatario.COLECTIVO,
        destinatarioId: idDe(proyecto.colectivo),
        referenciaPerfil: referencia,
        titulo: `Una colaboradora se dio de baja de «${titulo}»`,
        texto: colaboracion.razonDesanotado ? `Razón: ${colaboracion.razonDesanotado}` : '',
        enlace: enlaceAPostulacion(colaboracion)
      }])
    }
    const textos = {
      ACEPTADA: 'Te aceptaron en el proyecto. Ya podés coordinar con el colectivo.',
      RECHAZADA: 'El colectivo rechazó tu postulación.',
      DESANOTADA: 'El colectivo te desasoció del proyecto.'
    }
    return this.avisar([{
      destinatarioTipo: Destinatario.COLABORADOR,
      destinatarioId: idDe(colaboracion.colaborador),
      referenciaPerfil: referencia,
      titulo: `Tu postulación en «${titulo}»`,
      texto: [textos[estado], colaboracion.razonDesanotado && `Razón: ${colaboracion.razonDesanotado}`].filter(Boolean).join(' '),
      enlace: estado === 'ACEPTADA' && referencia
        ? `/proyectos/${referencia.proyectoId}#perfil-${referencia.perfilId}`
        : `/proyectos/${idDe(proyecto)}`
    }])
  }

  // Avisa al colectivo de las coincidencias. Al publicar, también avisa a las colaboradoras aptas.
  // Devuelve cuántas colaboradoras recibieron el aviso.
  perfilNuevo(proyectoId, perfilId, { colectivoId, soloColectivo = false } = {}) {
    return this.proyectoService
      .getProyecto(proyectoId)
      .then((proyecto) => {
        const perfil = proyecto.getPerfil(perfilId)
        if (!perfil || !perfil.estaAbierto() || proyecto.estado !== 'VIGENTE') return 0
        return this.colaboradorService
          .buscarConHabilidades({ requeridas: perfil.habilidadesRequeridas.map((h) => h._id) })
          .then(async (aptas) => {
            if (colectivoId) {
              const contactables = aptas.filter((colaboradora) => colaboradora.aceptaContacto === true)
              await this.avisar(contactables.map((colaboradora) =>
                this.avisoDeCoincidencia(colectivoId, colaboradora, proyecto, perfilId, perfil.descripcion)
              ))
            }
            if (soloColectivo) return 0
            return this.avisar(aptas.map((colaboradora) =>
              this.avisoDePerfil(idDe(colaboradora), proyecto, perfilId, perfil.descripcion)
            ))
          })
      })
      .catch((error) => {
        console.error('No se pudo avisar del perfil nuevo:', error.message)
        return 0
      })
  }

  avisoDeCoincidencia(colectivoId, colaboradora, proyecto, perfilId, descripcion) {
    const nombreCompleto = [colaboradora.nombre, colaboradora.apellido].filter(Boolean).join(' ')
    const nombre = colaboradora.nombreFantasia || nombreCompleto || colaboradora.urlPerfilGit || 'Colaboradora'
    return {
      destinatarioTipo: Destinatario.COLECTIVO,
      destinatarioId: colectivoId,
      referenciaPerfil: referenciaPerfil(proyecto, perfilId, descripcion),
      referenciaColaboradora: { colaboradorId: idDe(colaboradora), nombre },
      titulo: 'Colaboradora compatible con tu perfil',
      texto: `${nombre} tiene todas las habilidades requeridas del perfil «${descripcion}».`,
      enlace: `/panel/proyectos/${idDe(proyecto)}?pestana=buscar&perfil=${perfilId}`
    }
  }

  avisoDePerfil(colaboradorId, proyecto, perfilId, descripcion) {
    return {
      destinatarioTipo: Destinatario.COLABORADOR,
      destinatarioId: colaboradorId,
      referenciaPerfil: referenciaPerfil(proyecto, perfilId, descripcion),
      titulo: 'Un proyecto busca tu perfil',
      texto: descripcion,
      enlace: `/proyectos/${idDe(proyecto)}#perfil-${perfilId}`
    }
  }

  async avisarPerfilesCompatibles(colaboradorId, proyectos, habilidadesAnteriores) {
    const anteriores = new Set(habilidadesAnteriores)
    const ahora = new Date()
    const coincidencias = proyectos.flatMap((proyecto) => proyecto.perfilesQueEncajan
      .filter((perfil) => perfil.busquedaAbierta && (!perfil.abiertaHasta || new Date(perfil.abiertaHasta) >= ahora))
      .filter((perfil) => perfil.habilidadesRequeridas.some((h) => !anteriores.has(h.codigo)))
      .map((perfil) => ({ proyecto, perfil })))
    if (coincidencias.length === 0) return 0

    const colaboradora = await this.colaboradorService.getColaborador(colaboradorId).catch((error) => {
      console.error('No se pudo comprobar el permiso de contacto:', error.message)
      return null
    })
    const avisos = coincidencias.flatMap(({ proyecto, perfil }) => {
      const propio = this.avisoDePerfil(colaboradorId, proyecto, perfil.id, perfil.descripcion)
      const colectivo = proyecto.colectivoId ?? proyecto.colectivo
      if (!colectivo || colaboradora?.aceptaContacto !== true) return [propio]
      return [propio, this.avisoDeCoincidencia(idDe(colectivo), colaboradora, proyecto, perfil.id, perfil.descripcion)]
    })
    return this.avisar(avisos)
  }
}
