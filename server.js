import dotenv from 'dotenv'
import { app } from './app.js'
import { geoInformationCache, seedAll } from './src/container.js'
import MongoDBClient from './src/config/MongoDBClient.js'

dotenv.config({ quiet: true })

const port = process.env.PORT || 3000

const start = () =>
  MongoDBClient.connect()
    .then(() => {
      // El seed al arrancar se activa por entorno (SEED_ON_START=true).
      // Borra y recarga los datos: no activarlo en producción.
      if (process.env.SEED_ON_START === 'true') {
        return seedAll()
      }
    })
    .then(() => {
      geoInformationCache.iniciar()
      app.listen(port, () => {
        console.log(`Servidor corriendo en port ${port}!`)
      })
    })
    .catch((error) => {
      console.error('No se pudo iniciar el servidor:', error.message)
      process.exit(1)
    })

start()
