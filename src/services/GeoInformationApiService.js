export class GeoInformationApiService {
  constructor(geoInformationSnapshot) {
    this.geoInformationSnapshot = geoInformationSnapshot
    this.url = 'http://lafronda.duckdns.org:8000'
    this.intentos = 0
  }

  getApiProvincesTree() {
    return this.getApiData('/provinces-tree').then((data) => {
      this.geoInformationSnapshot.provincesTree = data
      return data
    })
  }

  getApiProvinces() {
    return this.getApiData('/provinces').then((data) => {
      this.geoInformationSnapshot.provinces = data
      return data
    })
  }

  getApiLocations() {
    return this.getApiData('/locations').then((data) => {
      this.geoInformationSnapshot.locations = data
      return data
    })
  }

  getApiData(endpoint) {
    this.intentos = 0

    const intentar = () => {
      this.intentos++

      return fetch(this.url + endpoint)
        .then((response) => {
          if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`)
          }

          return response.json()
        })
        .catch((error) => {
          console.log(`Error en ${endpoint}, intento ${this.intentos}:`, error)

          if (this.intentos < 3) {
            return intentar()
          }

          throw error
        })
    }

    return intentar()
  }

  getProvinces() {
    return this.geoInformationSnapshot.provinces
  }

  getLocations() {
    return this.geoInformationSnapshot.locations
  }

  getProvincesTree() {
    return this.geoInformationSnapshot.provincesTree
  }
}
