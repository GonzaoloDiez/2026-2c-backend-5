import { jest, describe, test, expect } from '@jest/globals'
import { ColaboradorController } from '../../src/controllers/ColaboradorController.js'

describe('ColaboradorController - contacto privado', () => {
  const id = '6ad8225da2a9578fa099d1aa'

  test.each([
    [undefined, false],
    [{ colaboradorId: '6ad8225da2a9578fa099d1bb' }, false],
    [{ colaboradorId: id }, true]
  ])('incluye el contacto solo para su dueña: %j', async (usuario, propio) => {
    const service = { findById: jest.fn().mockResolvedValue({ id }) }
    const res = {
      set: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    }

    await new ColaboradorController(service).findById({ params: { id }, usuario }, res)

    expect(service.findById).toHaveBeenCalledWith(id, propio)
    expect(res.set).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
    expect(res.status).toHaveBeenCalledWith(200)
  })
})
