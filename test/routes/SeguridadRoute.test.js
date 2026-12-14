import express from 'express'
import { jest, afterAll, beforeAll, describe, expect, test } from '@jest/globals'
import { TokenService } from '../../src/services/TokenService.js'
import { ErrorHandler } from '../../src/middlewares/ErrorHandler.js'
import { ColaboracionSchema, ColaboracionDateSchema, CambioEstadoSchema } from '../../src/schemas/ColaboracionSchema.js'
import { MensajeSchema, MensajeLeidoSchema } from '../../src/schemas/MensajeSchema.js'

const colectivoId = '66f0c0ffee0000000000abcd'
const colaboradorId = '66f0c0ffee0000000000dcba'
const otroId = '66f0c0ffee0000000000ffff'
const tokenService = new TokenService({ secret: 'secreto-de-prueba' })

let servidor
let base

beforeAll(async () => {
  process.env.JWT_SECRET = 'secreto-de-prueba'
  process.env.CLAVE_MANTENIMIENTO = 'clave-de-prueba'
  const { authService } = await import('../../src/container.js')
  jest.spyOn(authService, 'me').mockImplementation(async (id) => {
    const cuenta = [colaboradora, colectivo].find((usuario) => usuario.id === id)
    return { colaboradorId: null, colectivoId: null, ...cuenta }
  })
  const { default: rutas } = await import('../../src/routes/router.js')
  const app = express()
  app.use(express.json())
  app.use(rutas)
  app.use(ErrorHandler)
  servidor = app.listen(0)
  await new Promise((resolve) => servidor.once('listening', resolve))
  base = `http://127.0.0.1:${servidor.address().port}`
})

afterAll(async () => {
  jest.restoreAllMocks()
  await new Promise((resolve) => servidor.close(resolve))
})

const pedir = (ruta, { method = 'GET', body, usuario, clave } = {}) => fetch(`${base}${ruta}`, {
  method,
  headers: {
    'Content-Type': 'application/json',
    ...(clave && { 'X-Clave-Mantenimiento': clave }),
    ...(usuario && { Authorization: `Bearer ${tokenService.firmar(usuario)}` })
  },
  ...(body && { body: JSON.stringify(body) })
})

const colaboradora = { id: 'u1', rol: 'COLABORADOR', colaboradorId }
const colectivo = { id: 'u2', rol: 'COLECTIVO', colectivoId }

describe('rutas privadas', () => {
  test('el registro de ambas cuentas sigue siendo público', async () => {
    expect((await pedir('/auth/registro/colaborador', { method: 'POST', body: {} })).status).toBe(400)
    expect((await pedir('/auth/registro/colectivo', { method: 'POST', body: {} })).status).toBe(400)
  })

  test('no se pueden crear colectivos ni colaboradoras sin cuenta (el alta es solo por registro)', async () => {
    const colectivoValido = { nombre: 'Sin cuenta', descripcion: 'Prueba', tipo: 'ONG' }
    const colaboradoraValida = { nombreFantasia: 'Sin cuenta' }
    expect((await pedir('/colectivos', { method: 'POST', body: colectivoValido })).status).toBe(404)
    expect((await pedir('/colaboradores', { method: 'POST', body: colaboradoraValida })).status).toBe(404)
  })

  test('los cuerpos ya no requieren repetir el id de la cuenta', () => {
    expect(ColaboracionSchema.safeParse({ perfilId: otroId }).success).toBe(true)
    expect(ColaboracionDateSchema.safeParse({ anonima: true }).success).toBe(true)
    expect(CambioEstadoSchema.safeParse({ estado: 'DESANOTADA' }).success).toBe(true)
    expect(MensajeSchema.safeParse({ colaboradorId, proyectoId: otroId, perfilId: otroId, texto: 'Hola' }).success).toBe(true)
    expect(MensajeLeidoSchema.safeParse({ leido: true }).success).toBe(true)
  })
  test('exigen token para editar perfiles y consultar postulaciones del colectivo', async () => {
    expect((await pedir(`/colaboradores/${colaboradorId}`, { method: 'PATCH', body: { aceptaContacto: true } })).status).toBe(401)
    expect((await pedir(`/colectivos/${colectivoId}/proyectos/${otroId}/colaboraciones`)).status).toBe(401)
  })

  test('un token de otra cuenta no permite modificar la entidad de la URL', async () => {
    expect((await pedir(`/colaboradores/${otroId}`, { method: 'PATCH', body: { aceptaContacto: true }, usuario: colaboradora })).status).toBe(403)
    expect((await pedir(`/colectivos/${otroId}/proyectos`, { method: 'POST', body: {}, usuario: colectivo })).status).toBe(403)
  })

  test('los ids de identidad enviados en el body no se aceptan como identidad', () => {
    expect(ColaboracionSchema.parse({ colaboradorId: otroId, perfilId: otroId })).not.toHaveProperty('colaboradorId')
    expect(CambioEstadoSchema.parse({ estado: 'ACEPTADA', colectivoId: otroId })).not.toHaveProperty('colectivoId')
    expect(MensajeSchema.parse({ colectivoId: otroId, colaboradorId, proyectoId: otroId, perfilId: otroId, texto: 'Hola' })).not.toHaveProperty('colectivoId')
    expect(MensajeLeidoSchema.parse({ leido: true, colaboradorId: otroId })).not.toHaveProperty('colaboradorId')
  })

  test('un token del rol incorrecto recibe 403 antes de llamar al service', async () => {
    expect((await pedir(`/colectivos/${colectivoId}/proyectos`, { method: 'POST', body: {}, usuario: colaboradora })).status).toBe(403)
    expect((await pedir(`/proyectos/${otroId}/colaboraciones`, { method: 'POST', body: {}, usuario: colectivo })).status).toBe(403)
    expect((await pedir('/mensajes', { method: 'POST', body: {}, usuario: colaboradora })).status).toBe(403)
    expect((await pedir(`/mensajes/${otroId}`, { method: 'PATCH', body: { leido: true }, usuario: colectivo })).status).toBe(403)
  })

  test('solo la destinataria puede confirmar la lectura y la lectura es irreversible', async () => {
    const { mensajeRepository } = await import('../../src/container.js')
    const { Mensaje } = await import('../../src/domains/Mensaje.js')
    const mensaje = new Mensaje({ colectivoId, colaboradorId, proyectoId: otroId, perfilId: otroId, texto: 'Hola' })
    mensaje.id = otroId
    jest.spyOn(mensajeRepository, 'findById').mockResolvedValue(mensaje)
    const guardar = jest.spyOn(mensajeRepository, 'save').mockResolvedValue(mensaje)
    const confirmar = (body, usuario) => pedir('/mensajes/' + otroId, { method: 'PATCH', body, usuario })

    expect((await confirmar({ leido: true })).status).toBe(401)
    for (const body of [{}, { leido: false }, { leido: 'true' }]) {
      expect((await confirmar(body, colaboradora)).status).toBe(400)
    }
    expect(mensaje.leido).toBe(false)
    expect(guardar).not.toHaveBeenCalled()

    for (let intento = 0; intento < 2; intento++) {
      const respuesta = await confirmar({ leido: true }, colaboradora)
      expect(respuesta.status).toBe(200)
      expect(await respuesta.json()).toMatchObject({ id: otroId, leido: true })
    }
    expect((await confirmar({ leido: false }, colaboradora)).status).toBe(400)
    expect(mensaje.leido).toBe(true)
  })

  test('las búsquedas personalizadas requieren el rol y la identidad correspondientes', async () => {
    const proyectos = '/proyectos/sugeridos?colaboradorId=' + otroId
    expect((await pedir(proyectos)).status).toBe(401)
    expect((await pedir(proyectos, { usuario: colectivo })).status).toBe(403)
    expect((await pedir(proyectos, { usuario: colaboradora })).status).toBe(403)
    const candidatas = '/colaboradores/sugeridos?colectivoId=' + otroId + '&proyectoId=' + otroId + '&perfilId=' + otroId
    expect((await pedir(candidatas, { usuario: colectivo })).status).toBe(403)
  })

  test('solo la clave de mantenimiento permite editar habilidades', async () => {
    expect((await pedir('/habilidades', { method: 'POST', body: {} })).status).toBe(401)
    expect((await pedir('/habilidades', { method: 'POST', body: {}, usuario: colaboradora })).status).toBe(401)
    expect((await pedir('/habilidades', { method: 'POST', body: {}, clave: 'incorrecta' })).status).toBe(401)
    expect((await pedir('/habilidades', { method: 'POST', body: {}, clave: 'clave-de-prueba' })).status).toBe(400)
    expect((await pedir('/habilidades/codigo', { method: 'DELETE' })).status).toBe(401)
    expect((await pedir('/habilidades/codigo', { method: 'PATCH', body: {} })).status).toBe(401)
    expect((await pedir('/habilidades/codigo', { method: 'PUT', body: {} })).status).toBe(401)
  })
})
