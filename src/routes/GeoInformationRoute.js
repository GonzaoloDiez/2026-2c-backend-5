import express from 'express'
import { GeoInformationApiController } from '../controllers/GeoInformationApiController.js'
import { geoInformationApiService } from '../container.js'

const router = express.Router()

const geoInformationApiController = new GeoInformationApiController(
  geoInformationApiService
)

// Endpoint para consultar el árbol de provincias
router.get('/provinces-tree', (req, res) =>
  geoInformationApiController.getProvincesTree(req, res)
)

// Endpoint para consultar las provincias
router.get('/provinces', (req, res) =>
  geoInformationApiController.getProvinces(req, res)
)

// Endpoint para consultar las localidades
router.get('/locations', (req, res) =>
  geoInformationApiController.getLocations(req, res)
)

export default router
