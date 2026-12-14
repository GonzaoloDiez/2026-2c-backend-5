// Foto en memoria de la información geográfica de la API externa.
// Arranca vacía y la va llenando GeoInformationCache cada cierto tiempo.
export class GeoInformationSnapshot {
  constructor() {
    this.provinces = null
    this.provincesTree = null
    this.locations = null
  }
}
