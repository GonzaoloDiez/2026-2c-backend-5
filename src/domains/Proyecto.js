import { DomainError } from '../errors/DomainError.js'
import { EstadoProyecto } from './enums/EstadoProyecto.js'

// Los perfiles se identifican por el id que les asigna Mongo al guardarlos (subdocumento).
// Se comparan como texto para aceptar el id que llega en la URL.
// Es una función del módulo y no un método privado: el modelo de Mongoose carga esta clase
// con loadClass y sus documentos no son instancias de Proyecto.
const indicePerfil = (perfiles, perfilId) =>
  perfiles.findIndex((p) => String(p.id ?? p._id) === String(perfilId))

export class Proyecto {
  /** @param {string} titulo
      @param {string} descripcion
      @param {string} colectivo id del colectivo dueño
      @param {Perfil[]} perfiles
      @param {EstadoProyecto} estado */
  constructor(titulo, descripcion, colectivo, perfiles = [], estado = EstadoProyecto.VIGENTE) {
    this.titulo = titulo
    this.descripcion = descripcion
    this.colectivo = colectivo
    this.perfiles = perfiles
    this.estado = estado
  }

  validarColaboracion(colaborador, perfilId) {
    if (this.finalizado()) {
      throw new DomainError('El proyecto está cerrado')
    }
    const perfil = this.getPerfil(perfilId)
    if (!perfil) {
      throw new DomainError(`El proyecto no tiene un perfil con el id '${perfilId}'`)
    }
    return perfil.esApto(colaborador)
  }

  perfilesAptosPara(colaborador) {
    return this.perfiles.filter((perfil) => perfil.esApto(colaborador))
  }

  finalizar() {
    this.estado = EstadoProyecto.FINALIZADO
  }

  finalizado() {
    return this.estado === EstadoProyecto.FINALIZADO
  }

  /** @returns {Perfil | undefined} */
  getPerfil(perfilId) {
    return this.perfiles[indicePerfil(this.perfiles, perfilId)]
  }

  /** @param {Perfil} perfil
      @returns {Perfil} el perfil tal como quedó en la lista */
  agregarPerfil(perfil) {
    this.perfiles.push(perfil)
    return this.perfiles[this.perfiles.length - 1]
  }

  // Copia los datos del perfil nuevo sobre el existente: así conserva su id.
  /** @returns {Perfil | undefined} el perfil actualizado, o undefined si no existía */
  reemplazarPerfil(perfilId, perfil) {
    const actual = this.getPerfil(perfilId)
    if (!actual) return undefined
    Object.assign(actual, perfil)
    return actual
  }

  /** @returns {Perfil | undefined} el perfil quitado, o undefined si no existía */
  quitarPerfil(perfilId) {
    const index = indicePerfil(this.perfiles, perfilId)
    if (index === -1) return undefined
    const [quitado] = this.perfiles.splice(index, 1)
    return quitado
  }
}
