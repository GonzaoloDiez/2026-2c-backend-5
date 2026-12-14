// const Habilidad = require('../../src/domains/Habilidad');
import { Habilidad } from '../../src/domains/Habilidad.js'

test('Cracion de instancia de Habilidad', () => {
  const titulo = 'JavaScript'
  const descripcion = 'Lenguaje de programación'
  const habilidad = new Habilidad({ titulo, descripcion })

  expect(habilidad.titulo).toBe(titulo)
  expect(habilidad.descripcion).toBe(descripcion)
  expect(habilidad.codigo).toBe('javascript')
})
