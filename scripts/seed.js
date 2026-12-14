import dotenv from 'dotenv'
import MongoDBClient from '../src/config/MongoDBClient.js'
import { seedAll } from '../src/container.js'

dotenv.config({ quiet: true })

// Carga los datos iniciales de src/repositories/seeds/*.json en la base configurada por entorno.
// Cada colección se borra y se vuelve a cargar: correrlo dos veces deja los mismos datos,
// pero pisa lo que se haya cargado a mano.
MongoDBClient.connect()
  .then(() => seedAll())
  .then((datos) => {
    Object.entries(datos).forEach(([entidad, lista]) => {
      console.log(`${entidad}: ${lista.length}`)
    })
  })
  .catch((error) => {
    console.error('No se pudo cargar el seed:', error.message)
    process.exitCode = 1
  })
  .finally(() => MongoDBClient.disconnect())
