// Paginación de todos los listados de la API (salvo geoinformación).
// Request:  ?page= y ?limit=, los dos opcionales.
// Respuesta: { items, page, limit, total, totalPages }.

// CONTROLLERS: lee page y limit de la query. Sin page (o si no es un número válido) va la
// página 1; sin limit (o si no es válido o supera el máximo), el máximo. El máximo sale de
// PAGINATION_LIMIT (10 si no está definido). Se lee en cada request y no al cargar el archivo:
// dotenv se carga después de importar los controllers.
export const leerPaginacion = (query) => {
  const limiteMaximo = Number(process.env.PAGINATION_LIMIT) || 10

  let page = Number.parseInt(query.page)
  if (Number.isNaN(page) || page < 1) {
    page = 1
  }

  let limit = Number.parseInt(query.limit)
  if (Number.isNaN(limit) || limit < 1 || limit > limiteMaximo) {
    limit = limiteMaximo
  }

  return { page, limit }
}

// SERVICES: arma la respuesta con los items de la página (ya convertidos a DTO) y el total.
export const armarPagina = (items, total, { page, limit }) => ({
  items,
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit)
})

// SERVICES: para listas que se arman en memoria (perfiles embebidos en el proyecto,
// búsquedas de sugeridos ordenadas por coincidencias). Recibe la lista completa y ya ordenada.
export const paginarLista = (lista, { page, limit }) => {
  const desde = (page - 1) * limit
  return armarPagina(lista.slice(desde, desde + limit), lista.length, { page, limit })
}

// REPOSITORIES: ejecuta una página de `consulta` (un find de Mongoose, ya ordenado) y cuenta
// los documentos que cumplen su mismo filtro. El orden tiene que ser fijo (terminar en _id):
// si no, Mongo puede devolver los documentos en otro orden entre una página y la siguiente.
// Las consultas de Mongoose recién se ejecutan cuando se las espera.
export const paginarConsulta = (consulta, { page, limit }) => {
  const total = consulta.model.countDocuments(consulta.getFilter())
  const pagina = consulta.skip((page - 1) * limit).limit(limit)

  return Promise.all([pagina, total]).then(([items, cantidad]) => ({ items, total: cantidad }))
}

// REPOSITORIES: lo que devuelve un listado paginado cuando ni hace falta consultar
// (por ejemplo, un id inválido).
export const paginaVacia = () => Promise.resolve({ items: [], total: 0 })
