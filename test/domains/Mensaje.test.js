import { Mensaje } from '../../src/domains/Mensaje.js'
import { DomainError } from '../../src/errors/DomainError.js'

const datosValidos = {
  colectivoId: '507f1f77bcf86cd799439011',
  colaboradorId: '507f1f77bcf86cd799439012',
  proyectoId: '507f1f77bcf86cd799439013',
  perfilId: '507f1f77bcf86cd799439014',
  texto: '  Tu perfil encaja con nuestro proyecto.  '
}

describe('Mensaje', () => {
  test('crea un mensaje no leído y normaliza el texto', () => {
    const mensaje = new Mensaje(datosValidos)

    expect(mensaje.id).toBeNull()
    expect(mensaje.texto).toBe('Tu perfil encaja con nuestro proyecto.')
    expect(mensaje.leido).toBe(false)
    expect(mensaje.fecha).toBeInstanceOf(Date)
  })

  test('rechaza un mensaje sin texto', () => {
    expect(() => new Mensaje({ ...datosValidos, texto: '   ' })).toThrow(
      DomainError
    )
  })

  test('marca el mensaje como leído', () => {
    const mensaje = new Mensaje(datosValidos)
    mensaje.marcarComoLeido()

    expect(mensaje.leido).toBe(true)
  })
})
