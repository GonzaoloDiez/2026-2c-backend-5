import { randomUUID } from 'node:crypto'
import express from 'express'
import mongoose from 'mongoose'
import { afterAll, beforeAll, describe, expect, test } from '@jest/globals'
import { ErrorHandler } from '../../src/middlewares/ErrorHandler.js'

// MONGODB_TEST_URI apunta a una instancia de pruebas. Cada ejecución usa su propia base.
const conMongo = process.env.MONGODB_TEST_URI ? describe : describe.skip

conMongo('contacto del perfil con JWT y MongoDB', () => {
  let servidor
  let base
  let titular
  let otra
  let colectivo
  let rutaPerfil
  const contacto = { mail: 'prueba@example.org', numeroTelefono: '+54 11 5555-0101' }

  async function pedir(metodo, ruta, estado, token, body) {
    const res = await fetch(base + ruta, {
      method: metodo,
      headers: { Connection: 'close', 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      ...(body && { body: JSON.stringify(body) })
    })
    expect({ metodo, ruta, estado: res.status }).toEqual({ metodo, ruta, estado })
    return res.status === 204 ? null : res.json()
  }

  beforeAll(async () => {
    process.env.JWT_SECRET = randomUUID()
    process.env.BCRYPT_ROUNDS = '4'
    const { default: rutas } = await import('../../src/routes/router.js')
    await mongoose.connect(process.env.MONGODB_TEST_URI, { dbName: 'test_contacto_' + randomUUID() })
    const app = express()
    app.use(express.json(), rutas, ErrorHandler)
    servidor = app.listen(0, '127.0.0.1')
    await new Promise((resolve) => servidor.once('listening', resolve))
    base = 'http://127.0.0.1:' + servidor.address().port

    const credenciales = { email: 'titular@example.org', password: 'solo-pruebas' }
    await pedir('POST', '/auth/registro/colaborador', 201, null, { ...credenciales, nombreFantasia: 'Titular' })
    titular = await pedir('POST', '/auth/login', 200, null, credenciales)
    otra = await pedir('POST', '/auth/registro/colaborador', 201, null, {
      ...credenciales, email: 'otra@example.org', nombreFantasia: 'Otra'
    })
    colectivo = await pedir('POST', '/auth/registro/colectivo', 201, null, {
      ...credenciales, email: 'ong@example.org', nombre: 'Colectivo', descripcion: 'Prueba', tipo: 'ONG'
    })
    rutaPerfil = '/colaboradores/' + titular.usuario.colaboradorId
  })

  afterAll(async () => {
    if (servidor) await new Promise((resolve) => {
      servidor.close(resolve)
      servidor.closeAllConnections()
    })
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
  })

  test('guarda, relee, edita parcialmente y borra mail y teléfono', async () => {
    const guardar = (cambios) => pedir('PATCH', rutaPerfil, 200, titular.token, { contacto: cambios })
    expect((await guardar(contacto)).contacto).toEqual(contacto)
    expect((await pedir('GET', rutaPerfil, 200, titular.token)).contacto).toEqual(contacto)
    expect((await guardar({ mail: '' })).contacto).toEqual({ numeroTelefono: contacto.numeroTelefono })
    expect((await pedir('GET', rutaPerfil + '/contacto', 200, titular.token)).contacto).toEqual({
      numeroTelefono: contacto.numeroTelefono
    })
    expect((await guardar(null)).contacto).toBeNull()
    expect((await pedir('GET', rutaPerfil, 200, titular.token)).contacto).toBeNull()
    const reemplazo = await pedir('PUT', rutaPerfil, 200, titular.token, {
      nombreFantasia: 'Titular', contacto: { mail: contacto.mail, numeroTelefono: '' }
    })
    expect(reemplazo.contacto).toEqual({ mail: contacto.mail })
    expect((await pedir('GET', rutaPerfil, 200, titular.token)).contacto).toEqual(reemplazo.contacto)
    expect(await pedir('GET', rutaPerfil, 200)).not.toHaveProperty('contacto')
    expect(await pedir('GET', rutaPerfil, 200, otra.token)).not.toHaveProperty('contacto')
    await pedir('GET', rutaPerfil + '/contacto', 401)
    await pedir('GET', rutaPerfil + '/contacto', 403, otra.token)
    await pedir('PATCH', rutaPerfil, 403, otra.token, { contacto: null })
  })

  test('un contacto mal formado se rechaza y se conserva el contacto anterior', async () => {
    await pedir('PATCH', rutaPerfil, 200, titular.token, { contacto })
    await pedir('PATCH', rutaPerfil, 400, titular.token, { contacto: { mail: 'test@dominio-.org' } })
    await pedir('PATCH', rutaPerfil, 400, titular.token, { contacto: { numeroTelefono: '-------' } })
    expect((await pedir('GET', rutaPerfil, 200, titular.token)).contacto).toEqual(contacto)
  })

  test('el colectivo accede al contacto solo durante la aceptación', async () => {
    const { ColaboracionModel } = await import('../../src/models/ColaboracionModel.js')
    const { ProyectoModel } = await import('../../src/models/ProyectoModel.js')
    const { ObjectId } = mongoose.Types
    const proyecto = await ProyectoModel.create({
      titulo: 'Prueba', descripcion: 'Perfil de prueba', colectivo: colectivo.usuario.colectivoId,
      perfiles: [{ descripcion: 'Desarrollo', habilidadesRequeridas: [new ObjectId()],
        tipoCompromiso: { cantidad: 2, tipo: 'HORAS_TOTALES' }, modalidadesColaboracion: ['GRATUITA'] }]
    })
    const postulacion = await ColaboracionModel.create({
      proyecto: proyecto.id, colaborador: titular.usuario.colaboradorId, perfilId: proyecto.perfiles[0].id,
      colectivo: colectivo.usuario.colectivoId, anonima: true
    })
    const sinProyecto = await pedir('POST', '/auth/registro/colectivo', 201, null, {
      email: 'otro-colectivo@example.org', password: 'solo-pruebas', tipo: 'ONG', nombre: 'Otro', descripcion: 'Prueba'
    })
    const rutaEstado = '/colaboraciones/' + postulacion.id + '/estado'
    await pedir('PATCH', rutaPerfil, 200, titular.token, { contacto })
    await pedir('GET', rutaPerfil + '/contacto', 403, colectivo.token)
    await pedir('PATCH', rutaEstado, 200, colectivo.token, { estado: 'ACEPTADA' })
    expect((await pedir('GET', rutaPerfil + '/contacto', 200, colectivo.token)).contacto).toEqual(contacto)
    await pedir('GET', rutaPerfil + '/contacto', 403, sinProyecto.token)
    const listaPublica = await pedir('GET', '/proyectos/' + proyecto.id + '/colaboraciones', 200)
    expect(listaPublica.items[0].colaborador).toBeNull()
    await pedir('PATCH', rutaEstado, 200, titular.token, { estado: 'DESANOTADA' })
    await pedir('GET', rutaPerfil + '/contacto', 403, colectivo.token)
  })

  test('la baja cancela pendientes, finaliza aceptadas y libera el lugar para otra persona', async () => {
    const { habilidadService } = await import('../../src/container.js')
    const habilidad = await habilidadService.create('Prueba de baja', 'Habilidad de prueba')
    const registro = (email) => pedir('POST', '/auth/registro/colaborador', 201, null, {
      email, password: 'solo-pruebas', nombreFantasia: email.split('@')[0], habilidadesCodigo: [habilidad.codigo]
    })
    const cuenta = await registro('baja@example.org')
    const suplente = await registro('suplente@example.org')
    const orgId = colectivo.usuario.colectivoId
    const proyecto = await pedir('POST', `/colectivos/${orgId}/proyectos`, 201, colectivo.token, {
      titulo: 'Proyecto de prueba de baja', descripcion: 'Con dos perfiles'
    })
    const base = `/colectivos/${orgId}/proyectos/${proyecto.id}`
    const crearPerfil = (descripcion) => pedir('POST', base + '/perfiles', 201, colectivo.token, {
      descripcion, habilidadesRequeridasCodigo: [habilidad.codigo], habilidadesOpcionalesCodigo: [],
      tipoCompromiso: { cantidad: 2, tipo: 'HORAS_TOTALES' }, modalidadesColaboracion: ['GRATUITA'], limiteColaboraciones: 1
    })
    const uno = await crearPerfil('Diseño')
    const dos = await crearPerfil('Desarrollo')
    const postular = (token, perfilId) => pedir('POST', `/proyectos/${proyecto.id}/colaboraciones`, 201, token, { perfilId })
    const pendiente = await postular(cuenta.token, uno.id)
    const activa = await postular(cuenta.token, dos.id)
    const reserva = await postular(suplente.token, dos.id)
    const aceptar = (id) => pedir('PATCH', `/colaboraciones/${id}/estado`, 200, colectivo.token, { estado: 'ACEPTADA' })
    await aceptar(activa.id)

    await pedir('DELETE', '/colaboradores/' + cuenta.usuario.colaboradorId, 204, cuenta.token)
    await pedir('GET', '/auth/me', 401, cuenta.token)
    const lista = await pedir('GET', base + '/colaboraciones', 200, colectivo.token)
    expect(lista.items.filter((item) => item.estado === 'DESANOTADA')).toHaveLength(2)
    expect(lista.items.find((item) => item.id === reserva.id).estado).toBe('PENDIENTE')
    for (const [id, anterior] of [[pendiente.id, 'PENDIENTE'], [activa.id, 'ACEPTADA']]) {
      expect(lista.items.find((item) => item.id === id)).toMatchObject({
        estado: 'DESANOTADA', estadoAntesDeBaja: anterior, desanotadaPor: 'COLABORADORA',
        razonDesanotado: 'Colaborador dado de baja', fechaResolucion: expect.any(String)
      })
    }
    expect((await aceptar(reserva.id)).estado).toBe('ACEPTADA')
  })

  test('la baja del colectivo cierra las pendientes y aceptadas de sus proyectos finalizados', async () => {
    const { ProyectoModel } = await import('../../src/models/ProyectoModel.js')
    const { ColaboracionModel } = await import('../../src/models/ColaboracionModel.js')
    const org = await pedir('POST', '/auth/registro/colectivo', 201, null, {
      email: 'baja-ong@example.org', password: 'solo-pruebas', tipo: 'ONG', nombre: 'Baja ONG', descripcion: 'Prueba'
    })
    const orgId = org.usuario.colectivoId
    const proyecto = await ProyectoModel.create({ colectivo: orgId, titulo: 'Historia', descripcion: 'Prueba', estado: 'FINALIZADO' })
    const postulaciones = await ColaboracionModel.create(['PENDIENTE', 'ACEPTADA'].map((estado) => ({
      proyecto: proyecto.id, perfilId: new mongoose.Types.ObjectId(), colectivo: orgId, colaborador: titular.usuario.colaboradorId, estado
    })))
    await pedir('DELETE', '/colectivos/' + orgId, 204, org.token)
    const lista = await pedir('GET', rutaPerfil + '/postulaciones', 200, titular.token)
    for (const { id, estado } of postulaciones) {
      expect(lista.items.find((item) => item.id === id)).toMatchObject({
        estado: 'DESANOTADA', estadoAntesDeBaja: estado, razonDesanotado: 'Colectivo dado de baja', desanotadaPor: 'COLECTIVO'
      })
    }
  })

  test('el perfil pagina proyectos únicos con participaciones públicas actuales o anteriores', async () => {
    const { ProyectoModel } = await import('../../src/models/ProyectoModel.js')
    const { ColaboracionModel } = await import('../../src/models/ColaboracionModel.js')
    const cuenta = await pedir('POST', '/auth/registro/colaborador', 201, null, {
      nombreFantasia: 'Historial', email: 'historial@example.org', password: 'solo-pruebas'
    })
    const colaborador = cuenta.usuario.colaboradorId
    const org = colectivo.usuario.colectivoId
    const crear = (titulo) => ProyectoModel.create({ titulo, descripcion: 'Resumen', colectivo: org })
    const anotar = (proyecto, estado, anonima = false) => ColaboracionModel.create({
      proyecto: proyecto.id, perfilId: new mongoose.Types.ObjectId(), colectivo: org, colaborador, estado, anonima
    })
    const actual = await crear('Actual')
    await anotar(actual, 'ACEPTADA')
    await anotar(actual, 'ACEPTADA')
    const anterior = await crear('Anterior')
    const salir = (c) => pedir('PATCH', '/colaboraciones/' + c.id + '/estado', 200, cuenta.token, { estado: 'DESANOTADA' })
    await salir(await anotar(anterior, 'ACEPTADA'))
    await salir(await anotar(await crear('Retirada'), 'PENDIENTE'))
    await anotar(await crear('Pendiente'), 'PENDIENTE')
    await anotar(await crear('Rechazada'), 'RECHAZADA')
    await anotar(await crear('Anónima'), 'ACEPTADA', true)
    const ruta = '/colaboradores/' + colaborador + '/proyectos?limit=1&page='
    for (const [page, proyecto] of [[1, actual], [2, anterior]]) {
      const pagina = await pedir('GET', ruta + page, 200)
      expect(pagina).toMatchObject({ total: 2, totalPages: 2, items: [{ id: proyecto.id, descripcion: 'Resumen', perfiles: [] }] })
    }
  })

  test('una cuenta dada de baja pierde acceso aunque conserve su JWT', async () => {
    await pedir('DELETE', '/colaboradores/' + otra.usuario.colaboradorId, 204, otra.token)
    await pedir('GET', '/auth/me', 401, otra.token)
    await pedir('GET', rutaPerfil + '/contacto', 401, otra.token)
  })
})
