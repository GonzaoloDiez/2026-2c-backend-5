import { z } from 'zod'

// Todos los listados de la API (salvo geoinformación) son paginados: ver src/utils/paginacion.js.

// Uso: requestParams: { query: PaginacionQuery }, o { ...pathParams(...), query: PaginacionQuery }.
export const PaginacionQuery = z.object({
  page: z.int().min(1).optional().meta({
    description: 'Página a traer, empezando en 1. Si falta o no es válida, se usa 1.'
  }),
  limit: z.int().min(1).optional().meta({
    description: 'Elementos por página. Si falta, no es válido o supera el máximo ' +
      '(PAGINATION_LIMIT; 10 si no está definido), se usa el máximo.'
  })
})

// Para los listados que además tienen sus propios parámetros de query (los /sugeridos).
export const conPaginacion = (querySchema) => querySchema.extend(PaginacionQuery.shape)

// Respuesta de un listado: una página de `itemSchema`.
// Uso: content: json(paginaDe(ColectivoResponse))
export const paginaDe = (itemSchema) =>
  z.object({
    items: z.array(itemSchema),
    page: z.int(),
    limit: z.int(),
    total: z.int().meta({ description: 'Cantidad total de elementos, no solo los de esta página' }),
    totalPages: z.int()
  })
