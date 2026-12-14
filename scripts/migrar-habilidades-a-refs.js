import dotenv from 'dotenv'
import mongoose from 'mongoose'
import MongoDBClient from '../src/config/MongoDBClient.js'

dotenv.config({ quiet: true })

// Migra los datos guardados con habilidades embebidas ({ codigo, titulo }) a referencias
// (ObjectId de la colección 'habilidades'), en proyectos (perfiles) y colaboradores.
// Trabaja sobre las colecciones crudas para no pasar por los casts del schema nuevo.
// Primero resuelve todo y, si algún código no existe en el catálogo, aborta sin escribir.
// Es idempotente: lo que ya es ObjectId queda igual.

const aId = (idsPorCodigo, faltantes) => (habilidad) => {
  if (habilidad instanceof mongoose.Types.ObjectId) return habilidad
  const id = idsPorCodigo.get(habilidad?.codigo)
  if (!id) faltantes.add(habilidad?.codigo)
  return id
}

const migrar = () => {
  const db = mongoose.connection.db
  const habilidades = db.collection('habilidades')
  const proyectos = db.collection('proyectos')
  const colaboradores = db.collection('colaboradores')

  return habilidades
    .find({}, { projection: { codigo: 1 } }) // incluye las dadas de baja: pueden estar en uso
    .toArray()
    .then((catalogo) => {
      const idsPorCodigo = new Map(catalogo.map((h) => [h.codigo, h._id]))
      const faltantes = new Set()
      const convertir = aId(idsPorCodigo, faltantes)

      return Promise.all([proyectos.find({}).toArray(), colaboradores.find({}).toArray()])
        .then(([docsProyectos, docsColaboradores]) => {
          const cambiosProyectos = docsProyectos.map((proyecto) => ({
            updateOne: {
              filter: { _id: proyecto._id },
              update: {
                $set: {
                  perfiles: (proyecto.perfiles ?? []).map((perfil) => ({
                    ...perfil,
                    habilidadesRequeridas: (perfil.habilidadesRequeridas ?? []).map(convertir),
                    habilidadesOpcionales: (perfil.habilidadesOpcionales ?? []).map(convertir)
                  }))
                }
              }
            }
          }))
          const cambiosColaboradores = docsColaboradores.map((colaborador) => ({
            updateOne: {
              filter: { _id: colaborador._id },
              update: { $set: { habilidades: (colaborador.habilidades ?? []).map(convertir) } }
            }
          }))

          if (faltantes.size > 0) {
            throw new Error(
              `Hay habilidades que no están en el catálogo: ${[...faltantes].join(', ')}. ` +
              'Crealas en /habilidades y volvé a correr la migración. No se modificó nada.'
            )
          }

          return Promise.all([
            cambiosProyectos.length ? proyectos.bulkWrite(cambiosProyectos) : null,
            cambiosColaboradores.length ? colaboradores.bulkWrite(cambiosColaboradores) : null
          ]).then(() => ({
            proyectos: cambiosProyectos.length,
            colaboradores: cambiosColaboradores.length
          }))
        })
    })
}

MongoDBClient.connect()
  .then(() => migrar())
  .then(({ proyectos, colaboradores }) => {
    console.log(`Migrados: ${proyectos} proyecto(s) y ${colaboradores} colaborador(es).`)
    console.log('Ahora corré `node scripts/sync-indexes.js` para actualizar los índices.')
  })
  .catch((error) => {
    console.error('No se pudo migrar:', error.message)
    process.exitCode = 1
  })
  .finally(() => MongoDBClient.disconnect())
