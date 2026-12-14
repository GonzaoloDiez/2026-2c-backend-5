// scripts/migrar-colaboraciones-a-estados.js
import dotenv from 'dotenv'
import MongoDBClient from '../src/config/MongoDBClient.js'
import { ColaboracionModel } from '../src/models/ColaboracionModel.js'

dotenv.config({ quiet: true })

const col = () => ColaboracionModel.collection

MongoDBClient.connect()
  .then(() =>
    Promise.all([
      col().updateMany(
        { estado: { $exists: false }, eliminado: { $ne: true } },
        { $set: { estado: 'ACEPTADA' }, $unset: { eliminado: '' } }
      ),
      col().updateMany(
        { estado: { $exists: false }, eliminado: true },
        { $set: { estado: 'DESANOTADA' }, $unset: { eliminado: '' } }
      )
    ])
  )
  .then(([aceptadas, desanotadas]) => {
    console.log('Pasadas a ACEPTADA:', aceptadas.modifiedCount)
    console.log('Pasadas a DESANOTADA:', desanotadas.modifiedCount)
  })
  .catch((error) => {
    console.error('No se pudo migrar:', error.message)
    process.exitCode = 1
  })
  .finally(() => MongoDBClient.disconnect())
