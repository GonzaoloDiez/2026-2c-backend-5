import { DomainError } from '../errors/DomainError.js'

// Perfil que un proyecto necesita cubrir. Vive embebido en el proyecto.
export class Perfil {
  /** @param {string} descripcion
      @param {Habilidad[]} habilidadesRequeridas
      @param {Habilidad[]} habilidadesOpcionales
      @param {Compromiso} tipoCompromiso
      @param {ModalidadColaboracion[]} modalidadesColaboracion */
  constructor({
    descripcion,
    habilidadesRequeridas = [],
    habilidadesOpcionales = [],
    tipoCompromiso,
    modalidadesColaboracion = []
  }) {
    if (typeof descripcion !== 'string' || descripcion.trim() === '') {
      throw new DomainError('La descripción del perfil no puede estar vacía')
    }
    if (habilidadesRequeridas.length === 0) {
      throw new DomainError('El perfil necesita al menos una habilidad requerida')
    }
    if (modalidadesColaboracion.length === 0) {
      throw new DomainError('El perfil necesita al menos una modalidad de colaboración')
    }

    this.descripcion = descripcion.trim()
    this.habilidadesRequeridas = habilidadesRequeridas
    this.habilidadesOpcionales = habilidadesOpcionales
    this.tipoCompromiso = tipoCompromiso
    this.modalidadesColaboracion = modalidadesColaboracion
  }

  /** @param {Colaborador} colaborador
      @returns {boolean} */
  esApto(colaborador) {
    return colaborador.poseeTodasLasHabilidades(this.habilidadesRequeridas)
  }

  // Cuántas de las habilidades opcionales tiene: las búsquedas ordenan por este número.
  /** @param {{ habilidades: Habilidad[] }} colaborador
      @returns {number} */
  coincidenciasOpcionales(colaborador) {
    return this.habilidadesOpcionales.filter((opcional) =>
      colaborador.habilidades.some((propia) => propia.codigo === opcional.codigo)
    ).length
  }
}
