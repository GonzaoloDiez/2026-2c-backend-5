import { jest } from '@jest/globals'
import { Colaborador } from '../../src/domains/Colaborador.js'
import { Colaboracion } from '../../src/domains/Colaboracion.js'
import { Habilidad } from '../../src/domains/Habilidad.js'
import { Pronombre } from '../../src/domains/enums/Pronombre.js'

let habilidad1
let habilidad2
let persona1
let conjuntoHabilidades1 = []

beforeEach(() => {
  habilidad1 = new Habilidad({ titulo: 'JavaScript', descripcion: 'Lenguaje de programación' })
  habilidad2 = new Habilidad({ titulo: 'Python', descripcion: 'Lenguaje de programación' })

  persona1 = new Colaborador({
    nombre: 'Dave',
    apellido: 'Grohl',
    pronombres: [Pronombre.EL, Pronombre.ELLO],
    presentacion: 'Musico y compositor',
    contacto: { email: 'dave.grohl@foo.com' }
  })

  conjuntoHabilidades1 = [habilidad1, habilidad2]
})

describe('Colaborador - dominio', () => {
  test('Un usuario puede verificar si tiene alguna habilidad de un conjunto', () => {
    const conHabilidades = new Colaborador({
      nombreFantasia: 'The Foo',
      habilidades: [habilidad1, habilidad2]
    })
    expect(conHabilidades.poseeAlgunaHabilidad(conjuntoHabilidades1)).toBe(true)
    expect(persona1.poseeAlgunaHabilidad(conjuntoHabilidades1)).toBe(false)
  })

  test('Un usuario puede identificarse con nombreFantasia, urlPerfilGit, o nombre y apellido', () => {
    expect(() => new Colaborador({ nombreFantasia: 'Foo' })).not.toThrow()
    expect(() => new Colaborador({ urlPerfilGit: 'https://github.com/foo' })).not.toThrow()
    expect(() => new Colaborador({ nombre: 'Foo', apellido: 'Bar' })).not.toThrow()
  })

  test('el usuario debe al menos tener un nombreFantasia, urlPerfilGit, o nombre y apellido', () => {
    expect(() => new Colaborador({})).toThrow()
    expect(
      () => new Colaborador({ nombreFantasia: '', urlPerfilGit: '', nombre: '', apellido: '' })
    ).toThrow(
      'El colaborador debe identificarse con al menos uno de: nombreFantasia, urlPerfilGit, o nombre y apellido.'
    )
  })
})

describe('Colaborador - colaboraciones', () => {
  test('Un colaborador puede registrar una colaboracion', () => {
    persona1.registrarColaboracion(new Colaboracion('10', '1', 'perfil-1'))
    expect(persona1.colaboraciones.length).toBe(1)
    expect(persona1.participoEnProyecto('10')).toBe(true)
  })

  test('Un colaborador nuevo no tiene colaboraciones', () => {
    expect(persona1.colaboraciones).toEqual([])
    expect(persona1.participoEnProyecto('10')).toBe(false)
  })

  test('No se duplica la colaboracion en el mismo proyecto', () => {
    persona1.registrarColaboracion(new Colaboracion('10', '1', 'perfil-1'))
    persona1.registrarColaboracion(new Colaboracion('10', '1', 'perfil-1'))
    expect(persona1.colaboraciones.length).toBe(1)
  })

  test('Puede registrar colaboraciones en proyectos distintos', () => {
    persona1.registrarColaboracion(new Colaboracion('10', '1', 'perfil-1'))
    persona1.registrarColaboracion(new Colaboracion('11', '1', 'perfil-1'))
    expect(persona1.colaboraciones.length).toBe(2)
  })

  test('No se puede registrar algo que no es una Colaboracion', () => {
    expect(() => persona1.registrarColaboracion({ proyectoId: '10' })).toThrow(
      'Se debe registrar una instancia de Colaboracion'
    )
  })

  test('No se puede registrar la colaboracion de otro colaborador', () => {
    persona1.id = 1
    expect(() => persona1.registrarColaboracion(new Colaboracion('10', '2', 'perfil-1'))).toThrow(
      'La colaboracion no pertenece a este colaborador'
    )
  })

  test('Acepta la colaboracion propia aunque el id venga como string', () => {
    persona1.id = 1
    expect(() => persona1.registrarColaboracion(new Colaboracion('10', '1', 'perfil-1'))).not.toThrow()
  })
})

describe('Colaborador - contacto', () => {
  // Los proyectos de un colectivo no se persisten dentro del colectivo: se mockea
  // `tieneProyecto` para probar solo la regla del contacto.
  let colectivoA
  let colectivoB

  beforeEach(() => {
    colectivoA = { tieneProyecto: jest.fn((proyectoId) => String(proyectoId) === '10') }
    colectivoB = { tieneProyecto: jest.fn(() => false) }
  })

  test('getContacto devuelve el contacto si participo en un proyecto del colectivo', () => {
    persona1.registrarColaboracion(new Colaboracion('10', '1', 'perfil-1'))
    expect(persona1.getContacto(colectivoA)).toEqual({ email: 'dave.grohl@foo.com' })
    expect(colectivoA.tieneProyecto).toHaveBeenCalledWith('10')
  })

  test('getContacto funciona si participo en varios proyectos y solo uno es del colectivo', () => {
    persona1.registrarColaboracion(new Colaboracion('99', '1', 'perfil-1'))
    persona1.registrarColaboracion(new Colaboracion('10', '1', 'perfil-1'))
    expect(persona1.getContacto(colectivoA)).toEqual({ email: 'dave.grohl@foo.com' })
  })

  test('getContacto falla si participo en proyectos de otro colectivo', () => {
    persona1.registrarColaboracion(new Colaboracion('10', '1', 'perfil-1'))
    expect(() => persona1.getContacto(colectivoB)).toThrow(
      'No se puede acceder al contacto: el colaborador no participo en ningun proyecto de este colectivo.'
    )
  })

  test('getContacto falla si no tiene colaboraciones', () => {
    expect(() => persona1.getContacto(colectivoA)).toThrow()
    expect(colectivoA.tieneProyecto).not.toHaveBeenCalled()
  })

  test('getContacto falla si el colectivo no tiene proyectos', () => {
    persona1.registrarColaboracion(new Colaboracion('10', '1', 'perfil-1'))
    const colectivoVacio = { tieneProyecto: jest.fn(() => false) }
    expect(() => persona1.getContacto(colectivoVacio)).toThrow()
  })
})
