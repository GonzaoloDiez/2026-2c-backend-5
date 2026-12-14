import dotenv from 'dotenv'
import MongoDBClient from '../src/config/MongoDBClient.js'
import { ColaboracionModel } from '../src/models/ColaboracionModel.js'

dotenv.config({ quiet: true })

// Borra los índices de 'colaboraciones' que ya no están en el schema (el viejo
// proyecto_1_colaborador_1) y crea los que faltan (proyecto + colaborador + perfilId).
MongoDBClient.connect()
  .then(() => ColaboracionModel.syncIndexes())
  .then((borrados) => {
    console.log('Índices eliminados:', borrados)
    return ColaboracionModel.listIndexes()
  })
  .then((indices) => {
    console.log('Índices actuales:')
    indices.forEach((indice) => console.log(' -', indice.name, JSON.stringify(indice.key)))
  })
  .catch((error) => {
    console.error('No se pudo sincronizar:', error.message)
    process.exitCode = 1
  })
  .finally(() => MongoDBClient.disconnect())
