export class GeoInformationApiController {
  constructor(geoInformationApiService) {
    this.geoInformationApiService = geoInformationApiService
  }

  getProvinces(req, res) {
    res.json(this.geoInformationApiService.getProvinces())
  }

  getLocations(req, res) {
    res.json(this.geoInformationApiService.getLocations())
  }

  getProvincesTree(req, res) {
    res.json(this.geoInformationApiService.getProvincesTree())
  }
}
