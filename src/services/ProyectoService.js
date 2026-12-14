import fs from 'fs'
import { Proyecto } from '../domains/Proyecto.js'
import { BadRequestError, NotFoundError } from '../errors/AppError.js'
import { perfilToDTO } from './PerfilService.js'

// La existencia del colectivo la valida ColectivoService antes de crear o actualizar.
// Los perfiles del proyecto los administra PerfilService.
export class ProyectoService {
  /** @param {ProyectoRepository} proyectoRepository
      @param {ColectivoRepository} colectivoRepository
      @param {ColaboradorRepository} colaboradorRepository para la búsqueda de proyectos sugeridos
      @param {ColaboracionRepository} colaboracionRepository para excluir los proyectos donde ya colabora */
  constructor(proyectoRepository, colectivoRepository, colaboradorRepository, colaboracionRepository) {
    this.proyectoRepository = proyectoRepository
    this.colectivoRepository = colectivoRepository
    this.colaboradorRepository = colaboradorRepository
    this.colaboracionRepository = colaboracionRepository
  }

  // Lo que la API muestra de un proyecto.
  toDTO(proyecto) {
    return {
      id: String(proyecto.id ?? proyecto._id),
      titulo: proyecto.titulo,
      descripcion: proyecto.descripcion,
      // Por dentro el campo es `colectivo` (referencia de Mongo); la API expone el id como texto.
      colectivoId: String(proyecto.colectivo),
      perfiles: proyecto.perfiles.map(perfilToDTO),
      estado: proyecto.estado
    }
  }

  findAll() {
    return this.proyectoRepository
      .findAll()
      .then((proyectos) => proyectos.map((p) => this.toDTO(p)))
  }

  findById(id) {
    return this.#getProyecto(id).then((proyecto) => this.toDTO(proyecto))
  }

  findByColectivoId(colectivoId) {
    return this.proyectoRepository
      .findByColectivoId(colectivoId)
      .then((proyectos) => proyectos.map((p) => this.toDTO(p)))
  }

  // Se crea sin perfiles: se agregan después por /perfiles.
  create({ titulo, descripcion, colectivoId }) {
    const proyecto = new Proyecto(titulo, descripcion, colectivoId)

    return this.proyectoRepository
      .create(proyecto)
      .then((proyectoGuardado) => this.toDTO(proyectoGuardado))
  }

  // Solo cambia título y descripción: el estado y los perfiles se conservan,
  // así un PUT no puede reabrir un proyecto finalizado.
  update(id, { titulo, descripcion }) {
    return this.#getProyecto(id)
      .then((proyecto) => {
        if (proyecto.finalizado()) {
          throw new BadRequestError(`El proyecto con id '${id}' ya está finalizado.`)
        }
        proyecto.titulo = titulo
        proyecto.descripcion = descripcion
        return this.proyectoRepository.save(proyecto)
      })
      .then((proyectoGuardado) => this.toDTO(proyectoGuardado))
  }

  delete(id) {
    return this.proyectoRepository.delete(id).then((proyectoBorrado) => {
      if (!proyectoBorrado) {
        throw new NotFoundError(`No se encontró un proyecto con el id '${id}'.`)
      }
    })
  }

  finalizarProyecto(id) {
    return this.#getProyecto(id)
      .then((proyecto) => {
        if (proyecto.finalizado()) {
          throw new BadRequestError(`El proyecto con id '${id}' ya está finalizado.`)
        }
        proyecto.finalizar()
        return this.proyectoRepository.save(proyecto)
      })
      .then((proyectoGuardado) => this.toDTO(proyectoGuardado))
  }

  seed() {
    // Los datos viven en src/repositories/seeds/proyectos.json. Cada proyecto nombra a su colectivo
    // (los ids los genera Mongo). Sus perfiles los carga después PerfilService.seed.
    return fs.promises
      .readFile(new URL('../repositories/seeds/proyectos.json', import.meta.url), 'utf8')
      .then((contenido) => {
        const proyectos = JSON.parse(contenido)

        return this.colectivoRepository.findAll().then((colectivos) => {
          // Se resuelven los colectivos antes del reset: si falta alguno, no se borra nada.
          const datos = proyectos.map((p) => {
            const colectivo = colectivos.find((c) => c.nombre === p.colectivo)
            if (!colectivo) {
              throw new Error(
                `El seed de proyectos nombra un colectivo que no existe: '${p.colectivo}'.`
              )
            }
            return { titulo: p.titulo, descripcion: p.descripcion, colectivoId: colectivo.id }
          })

          return this.proyectoRepository.reset().then(() => {
            return Promise.all(datos.map((d) => this.create(d)))
          })
        })
      })
  }

  // Proyecto sugerido: además de sus datos, los perfiles para los que la colaboradora
  // es apta, con cuántas de sus habilidades opcionales también tiene.
  toSugeridoDTO(proyecto, perfilesQueEncajan) {
    return {
      id: String(proyecto.id ?? proyecto._id),
      titulo: proyecto.titulo,
      descripcion: proyecto.descripcion,
      colectivoId: String(proyecto.colectivo),
      estado: proyecto.estado,
      perfilesQueEncajan: perfilesQueEncajan.map(({ perfil, coincidenciasOpcionales }) => ({
        ...perfilToDTO(perfil),
        coincidenciasOpcionales
      }))
    }
  }

  buscarParaColaborador({ colaboradorId }) {
    return this.colaboradorRepository
      .findById(colaboradorId)
      .then((colaborador) => {
        if (!colaborador) {
          throw new NotFoundError(`No se encontró un colaborador con el id '${colaboradorId}'.`)
        }
        const habilidades = colaborador.habilidades.map((h) => h.codigo)

        return this.colaboracionRepository
          .findProyectoIdsByColaborador(colaboradorId)
          .then((excluirIds) =>
            this.proyectoRepository.buscarParaHabilidades({ habilidades, excluirIds })
          )
          // Vigentes con algún perfil para el que es apta (todas las requeridas), primero los
          // que tienen un perfil con más coincidencias en las opcionales.
          .then((proyectos) =>
            proyectos
              .map((proyecto) => ({
                proyecto,
                perfiles: proyecto
                  .perfilesAptosPara(colaborador)
                  .map((perfil) => ({
                    perfil,
                    coincidenciasOpcionales: perfil.coincidenciasOpcionales(colaborador)
                  }))
                  .sort((a, b) => b.coincidenciasOpcionales - a.coincidenciasOpcionales)
              }))
              .filter(({ perfiles }) => perfiles.length > 0)
              .sort(
                (a, b) =>
                  b.perfiles[0].coincidenciasOpcionales - a.perfiles[0].coincidenciasOpcionales
              )
              .map(({ proyecto, perfiles }) => this.toSugeridoDTO(proyecto, perfiles))
          )
      })
  }

  #getProyecto(id) {
    return this.proyectoRepository.findById(id).then((proyecto) => {
      if (!proyecto) {
        throw new NotFoundError(`No se encontró un proyecto con el id '${id}'.`)
      }
      return proyecto
    })
  }
}
