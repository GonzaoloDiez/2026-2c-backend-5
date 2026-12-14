import { HabilidadModel } from '../models/HabilidadModel.js'

// Las habilidades se identifican por su código (el título normalizado), no por el _id.
export class HabilidadRepository {
  constructor() {
    this.model = HabilidadModel
  }

  reset() {
    return this.model.deleteMany({})
  }

  findAll() {
    return this.model.find({ eliminado: { $ne: true } })
  }

  findByCodigo(codigo) {
    return this.model.findOne({ codigo, eliminado: { $ne: true } })
  }

  // Trae en una sola consulta las habilidades de varios códigos (proyectos y colaboradores).
  findByCodigos(codigos) {
    return this.model.find({
      codigo: { $in: codigos },
      eliminado: { $ne: true }
    })
  }

  create(habilidad) {
    const nuevaHabilidad = new this.model(habilidad)
    return nuevaHabilidad.save()
  }

  save(documento) {
    // `documento` viene de findByCodigo: save() manda solo los campos modificados ($set).
    return documento.save()
  }

  delete(codigo) {
    // Devuelve el documento dado de baja, o null si no existía o ya estaba dado de baja.
    return this.model.findOneAndUpdate(
      { codigo, eliminado: { $ne: true } },
      { eliminado: true },
      { returnDocument: 'after' }
    )
  }
}
