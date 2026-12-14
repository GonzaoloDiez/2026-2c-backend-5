import { Colaboracion } from './Colaboracion.js'
import { DomainError } from '../errors/DomainError.js'

export class Colaborador {
  constructor({
    nombreFantasia = null,
    urlPerfilGit = null,
    nombre = null,
    apellido = null,
    pronombres = [],
    presentacion = null,
    contacto = null,
    habilidades = [],
    aceptaContacto = false
  }) {
    Colaborador.validarIdentificacion({
      nombreFantasia,
      urlPerfilGit,
      nombre,
      apellido
    })

    this.id = null
    this.nombreFantasia = nombreFantasia
    this.urlPerfilGit = urlPerfilGit
    this.nombre = nombre
    this.apellido = apellido
    this.pronombres = pronombres
    this.presentacion = presentacion
    this.contacto = contacto
    this.habilidades = habilidades
    // Consentimiento para recibir mensajes de los colectivos. Sin él, no se le puede escribir.
    this.aceptaContacto = aceptaContacto
    this.colaboraciones = []
  }

  aceptaSerContactado() {
    return this.aceptaContacto === true
  }

  static validarIdentificacion({
    nombreFantasia,
    urlPerfilGit,
    nombre,
    apellido
  }) {
    const tieneFantasia = !!nombreFantasia && nombreFantasia.trim() !== ''
    const tieneGit = !!urlPerfilGit && urlPerfilGit.trim() !== ''
    const tieneNombreCompleto =
      !!nombre && !!apellido && nombre.trim() !== '' && apellido.trim() !== ''

    if (!tieneFantasia && !tieneGit && !tieneNombreCompleto) {
      throw new DomainError(
        'El colaborador debe identificarse con al menos uno de: nombreFantasia, urlPerfilGit, o nombre y apellido.'
      )
    }
  }

  poseeAlgunaHabilidad(habilidadesBuscadas = []) {
    return this.habilidades.some((miHab) =>
      habilidadesBuscadas.some((reqHab) => reqHab.codigo === miHab.codigo)
    )
  }

  poseeTodasLasHabilidades(habilidadesBuscadas = []) {
    return habilidadesBuscadas.every((reqHab) =>
      this.habilidades.some((miHab) => reqHab.codigo === miHab.codigo)
    )
  }

  registrarColaboracion(colaboracion) {
    if (!(colaboracion instanceof Colaboracion)) {
      throw new DomainError('Se debe registrar una instancia de Colaboracion')
    }

    const colaboradorId =
      colaboracion.colaborador?.id ??
      colaboracion.colaboradorId ??
      colaboracion.colaborador
    if (this.id !== null && String(colaboradorId) !== String(this.id)) {
      throw new DomainError('La colaboracion no pertenece a este colaborador')
    }

    const proyectoId =
      colaboracion.proyecto?.id ??
      colaboracion.proyectoId ??
      colaboracion.proyecto
    if (this.participoEnProyecto(proyectoId)) {
      return
    }
    this.colaboraciones.push(colaboracion)
  }

  participoEnProyecto(proyectoId) {
    return this.colaboraciones.some((c) => {
      const id = c.proyecto?.id ?? c.proyectoId ?? c.proyecto
      return String(id) === String(proyectoId)
    })
  }

  getContacto(colectivo) {
    const participoEnElColectivo = this.colaboraciones.some((c) => {
      const id = c.proyecto?.id ?? c.proyectoId ?? c.proyecto
      return colectivo.tieneProyecto(id)
    })

    if (!participoEnElColectivo) {
      throw new DomainError(
        'No se puede acceder al contacto: el colaborador no participo en ningun proyecto de este colectivo.'
      )
    }
    return this.contacto
  }
}
