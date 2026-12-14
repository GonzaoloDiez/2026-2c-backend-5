import fs from 'fs'
import { Perfil } from '../domains/Perfil.js'
import { Compromiso } from '../domains/Compromiso.js'
import { BadRequestError, NotFoundError } from '../errors/AppError.js'

const habilidadToDTO = (habilidad) => ({
  codigo: habilidad.codigo,
  titulo: habilidad.titulo
})

// Lo que la API muestra de un perfil. ProyectoService lo usa para armar el DTO del proyecto.
export const perfilToDTO = (perfil) => ({
  id: String(perfil.id ?? perfil._id),
  descripcion: perfil.descripcion,
  habilidadesRequeridas: perfil.habilidadesRequeridas.map(habilidadToDTO),
  habilidadesOpcionales: perfil.habilidadesOpcionales.map(habilidadToDTO),
  tipoCompromiso: {
    cantidad: perfil.tipoCompromiso.cantidad,
    tipo: perfil.tipoCompromiso.tipo
  },
  modalidadesColaboracion: [...perfil.modalidadesColaboracion]
})

// Los perfiles viven embebidos en el proyecto: cada operación lee el proyecto,
// lo modifica con los métodos del dominio y lo vuelve a guardar.
export class PerfilService {
  /** @param {ProyectoRepository} proyectoRepository
      @param {ColaboradorService} colaboradorService resuelve los códigos de habilidad */
  constructor(proyectoRepository, colaboradorService) {
    this.proyectoRepository = proyectoRepository
    this.colaboradorService = colaboradorService
  }

  findAll(proyectoId) {
    return this.#getProyecto(proyectoId).then((proyecto) =>
      proyecto.perfiles.map(perfilToDTO)
    )
  }

  findById(proyectoId, perfilId) {
    return this.#getProyecto(proyectoId).then((proyecto) =>
      perfilToDTO(this.#getPerfil(proyecto, perfilId))
    )
  }

  create(proyectoId, datos) {
    return this.#getProyectoEditable(proyectoId).then((proyecto) =>
      this.#construirPerfil(datos).then((perfil) => {
        const agregado = proyecto.agregarPerfil(perfil)
        return this.proyectoRepository
          .save(proyecto)
          .then(() => perfilToDTO(agregado))
      })
    )
  }

  update(proyectoId, perfilId, datos) {
    return this.#getProyectoEditable(proyectoId).then((proyecto) => {
      this.#getPerfil(proyecto, perfilId) // 404 si no existe el perfil
      return this.#reemplazar(proyecto, perfilId, datos)
    })
  }

  patch(proyectoId, perfilId, cambios = {}) {
    return this.#getProyectoEditable(proyectoId).then((proyecto) => {
      const actual = this.#getPerfil(proyecto, perfilId)
      const codigos = (habilidades) => habilidades.map((h) => h.codigo)

      return this.#reemplazar(proyecto, perfilId, {
        descripcion: cambios.descripcion ?? actual.descripcion,
        habilidadesRequeridasCodigo:
          cambios.habilidadesRequeridasCodigo ?? codigos(actual.habilidadesRequeridas),
        habilidadesOpcionalesCodigo:
          cambios.habilidadesOpcionalesCodigo ?? codigos(actual.habilidadesOpcionales),
        tipoCompromiso: cambios.tipoCompromiso ?? {
          cantidad: actual.tipoCompromiso.cantidad,
          tipo: actual.tipoCompromiso.tipo
        },
        modalidadesColaboracion:
          cambios.modalidadesColaboracion ?? [...actual.modalidadesColaboracion]
      })
    })
  }

  delete(proyectoId, perfilId) {
    return this.#getProyectoEditable(proyectoId).then((proyecto) => {
      this.#getPerfil(proyecto, perfilId) // 404 si no existe el perfil
      proyecto.quitarPerfil(perfilId)
      return this.proyectoRepository.save(proyecto).then(() => undefined)
    })
  }

  seed() {
    // Los perfiles están en src/repositories/seeds/proyectos.json, dentro de cada proyecto.
    // Corre después de ProyectoService.seed, que crea los proyectos sin perfiles.
    return fs.promises
      .readFile(new URL('../repositories/seeds/proyectos.json', import.meta.url), 'utf8')
      .then((contenido) => {
        const proyectosSeed = JSON.parse(contenido)

        return this.proyectoRepository.findAll().then((proyectos) => {
          // Se resuelven todos los proyectos antes de cargar nada.
          const pendientes = proyectosSeed.flatMap((seed) => {
            const proyecto = proyectos.find((p) => p.titulo === seed.titulo)
            if (!proyecto) {
              throw new Error(
                `El seed de perfiles nombra un proyecto que no existe: '${seed.titulo}'.`
              )
            }
            return (seed.perfiles ?? []).map((datos) => ({ proyectoId: proyecto.id, datos }))
          })

          // De a uno: varios perfiles modifican el mismo proyecto y no deben pisarse.
          return pendientes.reduce(
            (cadena, { proyectoId, datos }) =>
              cadena.then((creados) =>
                this.create(proyectoId, datos).then((perfil) => [...creados, perfil])
              ),
            Promise.resolve([])
          )
        })
      })
  }

  #reemplazar(proyecto, perfilId, datos) {
    return this.#construirPerfil(datos).then((perfil) => {
      const actualizado = proyecto.reemplazarPerfil(perfilId, perfil)
      return this.proyectoRepository
        .save(proyecto)
        .then(() => perfilToDTO(actualizado))
    })
  }

  #getProyecto(proyectoId) {
    return this.proyectoRepository.findById(proyectoId).then((proyecto) => {
      if (!proyecto) {
        throw new NotFoundError(`No se encontró un proyecto con el id '${proyectoId}'.`)
      }
      return proyecto
    })
  }

  #getProyectoEditable(proyectoId) {
    return this.#getProyecto(proyectoId).then((proyecto) => {
      if (proyecto.finalizado()) {
        throw new BadRequestError(`El proyecto con id '${proyectoId}' ya está finalizado.`)
      }
      return proyecto
    })
  }

  #getPerfil(proyecto, perfilId) {
    const perfil = proyecto.getPerfil(perfilId)
    if (!perfil) {
      throw new NotFoundError(
        `No se encontró un perfil con el id '${perfilId}' en el proyecto '${proyecto.id}'.`
      )
    }
    return perfil
  }

  #construirCompromiso({ cantidad, tipo } = {}) {
    try {
      return new Compromiso(cantidad, tipo)
    } catch (err) {
      throw new BadRequestError(err.message)
    }
  }

  // Código de habilidad desconocido => 400 (el error está en lo que mandó el cliente).
  #construirPerfil({
    descripcion,
    habilidadesRequeridasCodigo,
    habilidadesOpcionalesCodigo = [],
    tipoCompromiso,
    modalidadesColaboracion
  }) {
    return Promise.all([
      this.colaboradorService.resolverHabilidades(habilidadesRequeridasCodigo),
      this.colaboradorService.resolverHabilidades(habilidadesOpcionalesCodigo)
    ]).then(([habilidadesRequeridas, habilidadesOpcionales]) => {
      return new Perfil({
        descripcion,
        habilidadesRequeridas,
        habilidadesOpcionales,
        tipoCompromiso: this.#construirCompromiso(tipoCompromiso),
        modalidadesColaboracion
      })
    })
  }
}
