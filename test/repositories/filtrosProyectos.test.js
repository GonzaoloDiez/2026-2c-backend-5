import { consultaDeProyectos, regexSinTildes } from '../../src/repositories/filtrosProyectos.js'
import { describe, test, expect } from '@jest/globals'

const AHORA = new Date('2026-11-17T12:00:00Z')
const NO_ELIMINADO = { eliminado: { $ne: true } }

describe('regexSinTildes', () => {
  test('encuentra el texto sin distinguir mayúsculas ni tildes, y la ñ como n', () => {
    const regex = regexSinTildes('diseno grafico')
    expect(regex.test('Diseño Gráfico para el sitio')).toBe(true)
    expect(regexSinTildes('DISEÑO').test('diseno')).toBe(true)
    expect(regex.test('Diseño web')).toBe(false)
  })

  test('los caracteres especiales se buscan tal cual', () => {
    expect(regexSinTildes('node.js').test('Node.js Backend')).toBe(true)
    expect(regexSinTildes('node.js').test('nodexjs')).toBe(false)
    expect(regexSinTildes('c++').test('Programación en C++')).toBe(true)
  })

  test('con completo, el texto tiene que ser exactamente ese', () => {
    const regex = regexSinTildes('cordoba', { completo: true })
    expect(regex.test('Córdoba')).toBe(true)
    expect(regex.test('Córdoba Capital')).toBe(false)
  })
})

describe('consultaDeProyectos', () => {
  test('sin filtros trae todos los proyectos que no fueron dados de baja', () => {
    expect(consultaDeProyectos()).toEqual({ $and: [NO_ELIMINADO] })
  })

  test('filtra por estado y por los colectivos que buscó el repositorio', () => {
    const consulta = consultaDeProyectos({ estado: 'FINALIZADO', tipoColectivo: 'ONG' }, { colectivosDelFiltro: ['k1'] })
    expect(consulta.$and).toEqual([NO_ELIMINADO, { estado: 'FINALIZADO' }, { colectivo: { $in: ['k1'] } }])
  })

  test('búsqueda abierta: proyecto vigente con algún perfil abierto y sin vencer; cerrada: el resto', () => {
    const abierta = {
      estado: 'VIGENTE',
      perfiles: {
        $elemMatch: { busquedaAbierta: { $ne: false }, $or: [{ abiertaHasta: null }, { abiertaHasta: { $gte: AHORA } }] }
      }
    }
    expect(consultaDeProyectos({ busqueda: 'ABIERTA' }, {}, AHORA).$and[1]).toEqual(abierta)
    expect(consultaDeProyectos({ busqueda: 'CERRADA' }, {}, AHORA).$and[1]).toEqual({ $nor: [abierta] })
  })

  test('los filtros de perfil los tiene que cumplir un mismo perfil', () => {
    const consulta = consultaDeProyectos(
      { habilidad: 'react', modalidad: 'GRATUITA', compromiso: 'HORAS_SEMANALES', habilidadesApta: ['h1', 'h2'] },
      { habilidadDelFiltro: 'h1' }
    )
    expect(consulta.$and[1]).toEqual({
      perfiles: {
        $elemMatch: {
          $or: [{ habilidadesRequeridas: 'h1' }, { habilidadesOpcionales: 'h1' }],
          modalidadesColaboracion: 'GRATUITA',
          'tipoCompromiso.tipo': 'HORAS_SEMANALES',
          habilidadesRequeridas: { $not: { $elemMatch: { $nin: ['h1', 'h2'] } } }
        }
      }
    })
  })

  test('si la habilidad pedida no existe, no encuentra ningún proyecto', () => {
    expect(consultaDeProyectos({ habilidad: 'no_existe' }, { habilidadDelFiltro: null })).toEqual({ _id: { $in: [] } })
  })

  test('el texto se busca en el proyecto, sus perfiles, el colectivo y las habilidades', () => {
    const consulta = consultaDeProyectos({ q: 'mapa' }, { colectivosDelTexto: ['k1'], habilidadesDelTexto: ['h3'] })
    const [titulo, descripcion, perfil, colectivo, requeridas, opcionales] = consulta.$and[1].$or
    expect(titulo.titulo.test('Mapa de murales')).toBe(true)
    expect(descripcion.descripcion.test('Un mapa')).toBe(true)
    expect(perfil['perfiles.descripcion'].test('API del mapa')).toBe(true)
    expect(colectivo).toEqual({ colectivo: { $in: ['k1'] } })
    expect(requeridas).toEqual({ 'perfiles.habilidadesRequeridas': { $in: ['h3'] } })
    expect(opcionales).toEqual({ 'perfiles.habilidadesOpcionales': { $in: ['h3'] } })
  })
})
