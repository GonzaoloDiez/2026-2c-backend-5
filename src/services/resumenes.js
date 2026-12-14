// Datos de una entidad relacionada que se incluyen dentro de otra respuesta (proyectos, mensajes),
// para que el front no tenga que pedirlos aparte. Llegan por populate; si la relación no se pobló
// o la entidad fue dada de baja, el resumen es null.

const idDe = (entidad) => String(entidad._id ?? entidad.id)

export const colectivoResumen = (colectivo) =>
  colectivo
    ? {
        id: idDe(colectivo),
        nombre: colectivo.nombre,
        descripcion: colectivo.descripcion,
        ubicacion: colectivo.ubicacion
          ? { tipo: colectivo.ubicacion.tipo, texto: colectivo.ubicacion.texto }
          : null,
        tipo: colectivo.tipo
      }
    : null

export const proyectoResumen = (proyecto) =>
  proyecto ? { id: idDe(proyecto), titulo: proyecto.titulo } : null

// Solo lo público de la colaboradora: nunca el contacto.
export const colaboradorResumen = (colaborador) =>
  colaborador
    ? {
        id: idDe(colaborador),
        nombreFantasia: colaborador.nombreFantasia ?? null,
        nombre: colaborador.nombre ?? null,
        apellido: colaborador.apellido ?? null,
        urlPerfilGit: colaborador.urlPerfilGit ?? null
      }
    : null
