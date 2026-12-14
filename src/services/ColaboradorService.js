import fs from 'fs'
import { Colaborador } from '../domains/Colaborador.js'
import { BadRequestError, NotFoundError } from '../errors/AppError.js'

export class ColaboradorService {
  /** @param {ColaboradorRepository} colaboradorRepository
      @param {HabilidadRepository} habilidadRepository
      @param {ProyectoRepository} proyectoRepository para la búsqueda de colaboradoras sugeridas
      @param {ColaboracionRepository} colaboracionRepository para excluir a quienes ya colaboran */
  constructor(colaboradorRepository, habilidadRepository, proyectoRepository, colaboracionRepository) {
    this.colaboradorRepository = colaboradorRepository
    this.habilidadRepository = habilidadRepository
    this.proyectoRepository = proyectoRepository
    this.colaboracionRepository = colaboracionRepository
  }

  // Lo que la API muestra de un colaborador. No incluye `colaboraciones`, que viven en su
  // propia colección, ni el contacto: se le escribe por la mensajería, y el contacto solo lo
  // ve el colectivo de un proyecto donde se anotó (ColaboracionService.findByProyectoDelColectivo).
  toDTO(colaborador) {
    return {
      id: String(colaborador.id || colaborador._id),
      nombreFantasia: colaborador.nombreFantasia,
      urlPerfilGit: colaborador.urlPerfilGit,
      nombre: colaborador.nombre,
      apellido: colaborador.apellido,
      pronombres: colaborador.pronombres,
      presentacion: colaborador.presentacion,
      aceptaContacto: colaborador.aceptaContacto === true,
      habilidades: colaborador.habilidades.map((habilidad) => ({
        codigo: habilidad.codigo,
        titulo: habilidad.titulo
      }))
    }
  }

  // Recibe el DTO o el documento: solo mira el consentimiento.
  puedeRecibirContactos(colaborador) {
    return colaborador.aceptaContacto === true
  }

  findAll() {
    return this.colaboradorRepository
      .findAll()
      .then((colaboradores) => colaboradores.map((c) => this.toDTO(c)))
  }

  findById(id) {
    return this.colaboradorRepository.findById(id).then((colaborador) => {
      if (!colaborador) {
        throw new NotFoundError(
          `No se encontró un colaborador con el id '${id}'.`
        )
      }
      return this.toDTO(colaborador)
    })
  }

  create({ nombreFantasia, urlPerfilGit, nombre, apellido, pronombres = [], presentacion, contacto, aceptaContacto = false, habilidadesCodigo = [] } = {}) {
    return this
      .resolverHabilidades(habilidadesCodigo)
      .then((habilidades) => {
        // new Colaborador valida que se identifique (fantasía, git o nombre y apellido).
        const colaborador = new Colaborador({ nombreFantasia, urlPerfilGit, nombre, apellido, pronombres, presentacion, contacto, aceptaContacto, habilidades })
        return this.colaboradorRepository.create(colaborador)
      })
      .then((colaboradorGuardado) => {
        return this.toDTO(colaboradorGuardado)
      })
  }

  update(id, { nombreFantasia, urlPerfilGit, nombre, apellido, pronombres = [], presentacion, contacto, aceptaContacto = false, habilidadesCodigo = [] } = {}) {
    return this.resolverHabilidades(habilidadesCodigo)
      .then((habilidades) => {
        const colaborador = new Colaborador({ nombreFantasia, urlPerfilGit, nombre, apellido, pronombres, presentacion, contacto, aceptaContacto, habilidades })
        return this.colaboradorRepository.update(id, colaborador)
      })
      .then((colaboradorActualizado) => {
        if (!colaboradorActualizado) {
          throw new NotFoundError(
            `No se encontró un colaborador con el id '${id}'.`
          )
        }
        return this.toDTO(colaboradorActualizado)
      })
  }

  patch(id, cambios = {}) {
    return this.colaboradorRepository
      .findById(id)
      .then((colaborador) => {
        if (!colaborador) {
          throw new NotFoundError(
            `No se encontró un colaborador con el id '${id}'.`
          )
        }

        if (cambios.nombreFantasia !== undefined) {
          colaborador.nombreFantasia = cambios.nombreFantasia
        }

        if (cambios.urlPerfilGit !== undefined) {
          colaborador.urlPerfilGit = cambios.urlPerfilGit
        }

        if (cambios.nombre !== undefined) {
          colaborador.nombre = cambios.nombre
        }

        if (cambios.apellido !== undefined) {
          colaborador.apellido = cambios.apellido
        }

        if (cambios.presentacion !== undefined) {
          colaborador.presentacion = cambios.presentacion
        }

        if (cambios.contacto !== undefined) {
          colaborador.contacto = cambios.contacto
        }

        if (cambios.aceptaContacto !== undefined) {
          colaborador.aceptaContacto = cambios.aceptaContacto
        }

        if (cambios.pronombres !== undefined) {
          if (!Array.isArray(cambios.pronombres)) {
            throw new BadRequestError(
              'El campo \'pronombres\' debe ser un arreglo.'
            )
          }
          colaborador.pronombres = cambios.pronombres
        }

        // Las habilidades se buscan en Mongo: si no cambian, se sigue con el colaborador tal cual.
        if (cambios.habilidadesCodigo === undefined) {
          return colaborador
        }
        return this.resolverHabilidades(cambios.habilidadesCodigo).then(
          (habilidades) => {
            colaborador.habilidades = habilidades
            return colaborador
          }
        )
      })
      .then((colaborador) => {
        // Con los cambios aplicados, tiene que seguir identificado (regla del dominio).
        Colaborador.validarIdentificacion(colaborador)
        return this.colaboradorRepository.save(colaborador)
      })
      .then((colaboradorGuardado) => {
        return this.toDTO(colaboradorGuardado)
      })
  }

  delete(id) {
    return this.colaboradorRepository
      .delete(id)
      .then((colaboradorBorrado) => {
        if (!colaboradorBorrado) {
          throw new NotFoundError(
            `No se encontró un colaborador con el id '${id}'.`
          )
        }
      })
  }

  seed() {
    // Los datos viven en src/repositories/seeds/colaboradores.json. Se lee antes del reset:
    // si el JSON tiene un error, no se borra nada.
    return fs.promises
      .readFile(new URL('../repositories/seeds/colaboradores.json', import.meta.url), 'utf8')
      .then((contenido) => {
        const colaboradores = JSON.parse(contenido)

        return this.colaboradorRepository.reset().then(() => {
          // Pasan por create: se aplican las mismas validaciones que en la API.
          return Promise.all(colaboradores.map((c) => this.create(c)))
        })
      })
  }

  // Busca en Mongo las habilidades de los códigos pedidos. Devuelve una promesa.
  resolverHabilidades(habilidadesCodigo = []) {
    if (!Array.isArray(habilidadesCodigo)) {
      return Promise.reject(
        new BadRequestError('El campo \'habilidadesCodigo\' debe ser un array.')
      )
    }
    return this.habilidadRepository
      .findByCodigos(habilidadesCodigo)
      .then((habilidades) => {
        // Respeta el orden pedido y avisa por el primer código que no existe.
        return habilidadesCodigo.map((codigo) => {
          const habilidad = habilidades.find((h) => h.codigo === codigo)
          if (!habilidad) {
            throw new BadRequestError(
              `No existe una habilidad con el código '${codigo}'.`
            )
          }
          return habilidad
        })
      })
  }

  toCandidataDTO(c) {
    return {
      id: c._id,
      nombreFantasia: c.nombreFantasia,
      urlPerfilGit: c.urlPerfilGit,
      nombre: c.nombre,
      apellido: c.apellido,
      pronombres: c.pronombres,
      presentacion: c.presentacion,
      // Para saber si se le puede escribir por la mensajería.
      aceptaContacto: c.aceptaContacto === true,
      habilidades: c.habilidades.map((h) => ({
        codigo: h.codigo,
        titulo: h.titulo
      })),
      coincidenciasOpcionales: c.coincidenciasOpcionales
    }
  }

  buscarParaPerfil({ colectivoId, proyectoId, perfilId }) {
    return this.proyectoRepository
      .findById(proyectoId)
      .then((proyecto) => {
        if (!proyecto || String(proyecto.colectivo) !== String(colectivoId)) {
          throw new NotFoundError(
            `No se encontró un proyecto con el id '${proyectoId}' en el colectivo '${colectivoId}'.`
          )
        }
        const perfil = proyecto.getPerfil(perfilId)
        if (!perfil) {
          throw new NotFoundError(
            `No se encontró un perfil con el id '${perfilId}' en el proyecto '${proyectoId}'.`
          )
        }
        if (proyecto.finalizado()) {
          throw new BadRequestError(
            `El proyecto con id '${proyectoId}' ya está finalizado.`
          )
        }

        return this.colaboracionRepository
          .findColaboradorIdsByProyecto(proyectoId)
          .then((excluirIds) =>
            this.colaboradorRepository.buscarParaPerfil({
              requeridas: perfil.habilidadesRequeridas.map((h) => h.codigo),
              excluirIds
            })
          )
          // Primero quienes tienen más habilidades opcionales del perfil.
          .then((candidatas) =>
            candidatas
              .map((c) => ({ ...c, coincidenciasOpcionales: perfil.coincidenciasOpcionales(c) }))
              .sort((a, b) => b.coincidenciasOpcionales - a.coincidenciasOpcionales)
          )
      })
      .then((candidatas) => candidatas.map((c) => this.toCandidataDTO(c)))
  }
}
