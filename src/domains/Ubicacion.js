import { TipoUbicacion } from './enums/TipoUbicacion.js'
import { PROVINCIAS } from './enums/Provincia.js'
import { DomainError } from '../errors/DomainError.js'

export class Ubicacion {
  constructor(tipo, texto) {
    this.setTipo(tipo)
    this.setTexto(texto)
  }

  setTipo(tipo) {
    if (!Object.values(TipoUbicacion).includes(tipo)) {
      throw new DomainError(
        `Tipo de ubicacion inválida: ${tipo}. Permitidos: ${Object.values(TipoUbicacion).join(', ')}`
      )
    }

    this.tipo = tipo
  }

  setTexto(texto) {
    switch (this.tipo) {
      case TipoUbicacion.PAIS:
        this.texto = 'Argentina'
        break
      case TipoUbicacion.PROVINCIA:
        if (!PROVINCIAS.includes(texto)) {
          throw new DomainError(
            `Provincia inválida: ${texto}. Debe ser una de las 23 provincias.`
          )
        }
        this.texto = texto
        break
      case TipoUbicacion.CABA:
        this.texto = 'CABA'
        break
      case TipoUbicacion.CIUDAD_BARRIO:
        if (!texto || texto.trim() === '') {
          throw new DomainError('La ciudad/barrio no puede estar vacía')
        }
        this.texto = texto.trim()
        break
    }
  }
}
