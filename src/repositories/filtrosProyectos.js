import { EstadoProyecto } from '../domains/enums/EstadoProyecto.js'

// Traduce los filtros del listado de proyectos (GET /proyectos) a una consulta de Mongo.
// Son funciones puras: ProyectoRepository busca antes los ids que hacen falta (colectivos,
// habilidades) y se los pasa. Así la consulta se puede probar sin base de datos.

// Letras que se buscan con o sin tilde (y la ñ como n): "diseno" encuentra "Diseño".
const VARIANTES = {
  a: 'aáàäâ',
  e: 'eéèëê',
  i: 'iíìïî',
  o: 'oóòöô',
  u: 'uúùüû',
  n: 'nñ'
}

const escaparRegex = (caracter) => caracter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Expresión regular que encuentra `texto` sin distinguir mayúsculas ni tildes.
// Con `completo`, el campo tiene que ser exactamente ese texto (no solo contenerlo).
export const regexSinTildes = (texto, { completo = false } = {}) => {
  const base = texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
  const patron = [...base]
    .map((caracter) => {
      const variantes = VARIANTES[caracter]
      return variantes ? `[${variantes}${variantes.toUpperCase()}]` : escaparRegex(caracter)
    })
    .join('')
  return new RegExp(completo ? `^${patron}$` : patron, 'i')
}

// Un perfil está abierto si su búsqueda está abierta y no pasó la fecha de cierre.
// Es la regla de Perfil.estaAbierto(), escrita como consulta.
const perfilAbierto = (ahora) => ({
  // $ne: false y no `true`: los perfiles guardados antes de que existiera el campo no lo tienen en
  // la base (Mongoose les pone el default `true` al leerlos, pero la consulta mira la base).
  busquedaAbierta: { $ne: false },
  $or: [{ abiertaHasta: null }, { abiertaHasta: { $gte: ahora } }]
})

// Consulta que no encuentra nada (por ejemplo, si piden una habilidad que no existe).
const NINGUNO = { _id: { $in: [] } }

/**
 * @param {object} criterio filtros ya validados:
 *   { q, habilidad, modalidad, compromiso, estado, busqueda, tipoColectivo, ubicacion,
 *     habilidadesApta }
 *   habilidadesApta: ids de las habilidades de una colaboradora (filtro aptoPara)
 * @param {object} ids lo que buscó el repositorio:
 *   colectivosDelFiltro: ids de los colectivos con ese tipo y ubicación (si se pidió alguno)
 *   habilidadDelFiltro: id de la habilidad pedida, o null si no existe
 *   colectivosDelTexto / habilidadesDelTexto: ids cuyo nombre o título contiene `q`
 * @param {Date} ahora para saber si una búsqueda ya cerró
 */
export const consultaDeProyectos = (criterio = {}, ids = {}, ahora = new Date()) => {
  const { q, habilidad, modalidad, compromiso, estado, busqueda, habilidadesApta } = criterio
  const condiciones = [{ eliminado: { $ne: true } }]

  if (criterio.proyectoIds) condiciones.push({ _id: { $in: criterio.proyectoIds } })
  if (estado) condiciones.push({ estado })

  // Búsqueda abierta: proyecto vigente con algún perfil abierto. Cerrada: todo lo demás.
  if (busqueda) {
    const abierta = { estado: EstadoProyecto.VIGENTE, perfiles: { $elemMatch: perfilAbierto(ahora) } }
    condiciones.push(busqueda === 'ABIERTA' ? abierta : { $nor: [abierta] })
  }

  if (ids.colectivosDelFiltro) condiciones.push({ colectivo: { $in: ids.colectivosDelFiltro } })

  // Los filtros de perfil los tiene que cumplir UN MISMO perfil del proyecto.
  const delPerfil = {}
  if (habilidad) {
    if (!ids.habilidadDelFiltro) return NINGUNO
    // Requerida u opcional
    delPerfil.$or = [
      { habilidadesRequeridas: ids.habilidadDelFiltro },
      { habilidadesOpcionales: ids.habilidadDelFiltro }
    ]
  }
  if (modalidad) delPerfil.modalidadesColaboracion = modalidad
  if (compromiso) delPerfil['tipoCompromiso.tipo'] = compromiso
  // Apta = tiene TODAS las requeridas (Perfil.esApto): ninguna requerida queda fuera de las suyas.
  if (habilidadesApta) delPerfil.habilidadesRequeridas = { $not: { $elemMatch: { $nin: habilidadesApta } } }
  if (Object.keys(delPerfil).length > 0) condiciones.push({ perfiles: { $elemMatch: delPerfil } })

  // Texto: título, descripción, descripción de los perfiles, nombre del colectivo
  // o título de alguna habilidad (requerida u opcional).
  if (q) {
    const regex = regexSinTildes(q)
    const habilidadesDelTexto = ids.habilidadesDelTexto ?? []
    condiciones.push({
      $or: [
        { titulo: regex },
        { descripcion: regex },
        { 'perfiles.descripcion': regex },
        { colectivo: { $in: ids.colectivosDelTexto ?? [] } },
        { 'perfiles.habilidadesRequeridas': { $in: habilidadesDelTexto } },
        { 'perfiles.habilidadesOpcionales': { $in: habilidadesDelTexto } }
      ]
    })
  }

  return { $and: condiciones }
}
