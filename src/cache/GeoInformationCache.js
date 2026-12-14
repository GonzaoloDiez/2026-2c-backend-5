const DOS_HORAS_EN_MS = 7200000

// Mantiene actualizado el GeoInformationSnapshot: lo refresca al iniciar
// y después cada `intervaloMs`.
export class GeoInformationCache {
  constructor(geoInformationApiService, intervaloMs = DOS_HORAS_EN_MS) {
    this.geoInformationApiService = geoInformationApiService
    this.intervaloMs = intervaloMs
    this.timer = null
  }

  iniciar() {
    this.actualizar()
    this.timer = setInterval(() => this.actualizar(), this.intervaloMs)
  }

  detener() {
    clearInterval(this.timer)
    this.timer = null
  }

  actualizar() {
    this.geoInformationApiService.getApiProvinces().catch(console.error)
    this.geoInformationApiService.getApiLocations().catch(console.error)
    this.geoInformationApiService.getApiProvincesTree().catch(console.error)
  }
}
