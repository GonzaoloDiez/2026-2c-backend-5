// Opciones para los filtros de búsqueda de proyectos (GET /proyectos/filtros), en un solo pedido.
// Antes el front traía todas las páginas de habilidades y de colectivos y quitaba las ubicaciones
// repetidas; ahora lo resuelve la base (ver HabilidadRepository y ColectivoRepository).
export class FiltroService {
  constructor(habilidadService, colectivoService) {
    this.habilidadService = habilidadService
    this.colectivoService = colectivoService
  }

  // - habilidades: todo el catálogo, { codigo, titulo }, ordenado por título.
  //   (El valor del filtro `habilidad` es el código.)
  // - ubicaciones: las de los colectivos activos, sin repetir, { tipo, texto }, ordenadas por texto.
  //   (El valor del filtro `ubicacion` es el texto.)
  opcionesDeProyectos() {
    return Promise.all([
      this.habilidadService.catalogo(),
      this.colectivoService.ubicacionesDistintas()
    ]).then(([habilidades, ubicaciones]) => ({ habilidades, ubicaciones }))
  }
}
