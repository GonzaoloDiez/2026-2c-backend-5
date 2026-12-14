import { UnidadCompromiso } from './enums/UnidadCompromiso.js'

export class Compromiso {
  /** @param {number} cantidad
      @param {UnidadCompromiso} tipo */
  constructor(cantidad, tipo) {
    if (typeof cantidad !== 'number' || !Number.isFinite(cantidad) || cantidad <= 0) {
      throw new Error('La cantidad de horas debe ser un número mayor a 0')
    }
    if (!Object.values(UnidadCompromiso).includes(tipo)) {
      throw new Error('La unidad de compromiso no es válida')
    }
    this.cantidad = cantidad
    this.tipo = tipo
  }
}
