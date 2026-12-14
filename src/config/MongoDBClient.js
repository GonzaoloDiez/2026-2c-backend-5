import mongoose from 'mongoose'

export class MongoDBClient {
  static connect() {
    if (!process.env.MONGODB_URI) {
      return Promise.reject(new Error('Falta la variable de entorno MONGODB_URI'))
    }
    if (!process.env.MONGODB_DB_NAME) {
      return Promise.reject(new Error('Falta la variable de entorno MONGODB_DB_NAME'))
    }

    return mongoose
      .connect(process.env.MONGODB_URI, {
        dbName: process.env.MONGODB_DB_NAME,
        authSource: 'admin'
      })
      .then((conn) => {
        console.log(`MongoDB is connected: ${conn.connection.host}`)
        return conn
      })
  }

  static disconnect() {
    return mongoose.disconnect()
  }
}

export default MongoDBClient
