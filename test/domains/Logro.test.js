import { Logro } from '../../src/domains/Logro.js'
import { DomainError } from '../../src/errors/DomainError.js'

const datosValidos = () => ({
  proyectoId: '507f1f77bcf86cd799439013',
  titulo: '  Primera versión  ',
  porcentajeConcrecion: 40,
  urlSistema: 'https://demo.codigoavoluntad.org',
  urlCodigoFuente: 'https://github.com/colectivo/sitio'
})

describe('Logro - dominio', () => {
  test('crea un logro con sus datos y normaliza el texto', () => {
    const logro = new Logro(datosValidos())

    expect(logro.titulo).toBe('Primera versión')
    expect(logro.descripcion).toBe('')
    expect(logro.porcentajeConcrecion).toBe(40)
    expect(logro.urlSistema).toBe('https://demo.codigoavoluntad.org')
    expect(logro.fecha).toBeInstanceOf(Date)
  })

  test('los enlaces son opcionales', () => {
    const logro = new Logro({ ...datosValidos(), urlSistema: undefined, urlCodigoFuente: undefined })

    expect(logro.urlSistema).toBeNull()
    expect(logro.urlCodigoFuente).toBeNull()
  })

  test('rechaza un logro sin proyecto o sin título', () => {
    expect(() => new Logro({ ...datosValidos(), proyectoId: null })).toThrow(DomainError)
    expect(() => new Logro({ ...datosValidos(), titulo: ' ' })).toThrow(DomainError)
  })

  test.each([-1, 101, 40.5, '40'])('rechaza el porcentaje %p', (porcentaje) => {
    expect(() => new Logro({ ...datosValidos(), porcentajeConcrecion: porcentaje })).toThrow(DomainError)
  })

  test('acepta los extremos 0 y 100', () => {
    expect(new Logro({ ...datosValidos(), porcentajeConcrecion: 0 }).porcentajeConcrecion).toBe(0)
    expect(new Logro({ ...datosValidos(), porcentajeConcrecion: 100 }).porcentajeConcrecion).toBe(100)
  })

  test('rechaza enlaces que no son http(s)', () => {
    expect(() => new Logro({ ...datosValidos(), urlCodigoFuente: 'ftp://repo' })).toThrow(DomainError)
    expect(() => new Logro({ ...datosValidos(), urlSistema: 'no es una url' })).toThrow(DomainError)
  })

  test('los setters validan igual que el constructor', () => {
    const logro = new Logro(datosValidos())

    logro.setTitulo('Segunda versión')
    logro.setPorcentajeConcrecion(70)
    logro.setUrlSistema(null)

    expect(logro.titulo).toBe('Segunda versión')
    expect(logro.porcentajeConcrecion).toBe(70)
    expect(logro.urlSistema).toBeNull()
    expect(() => logro.setPorcentajeConcrecion(150)).toThrow(DomainError)
    expect(() => logro.setUrlCodigoFuente('ftp://repo')).toThrow(DomainError)
  })

  // Así los usa Mongoose: el modelo carga la clase con loadClass y los setters
  // se ejecutan sobre un objeto que no es instancia de Logro.
  test('los setters funcionan sobre un objeto que no es instancia de Logro', () => {
    const documento = { titulo: 'x', porcentajeConcrecion: 10 }

    Logro.prototype.setUrlCodigoFuente.call(documento, 'https://github.com/x/y')
    Logro.prototype.setPorcentajeConcrecion.call(documento, 55)

    expect(documento.urlCodigoFuente).toBe('https://github.com/x/y')
    expect(documento.porcentajeConcrecion).toBe(55)
  })
})
