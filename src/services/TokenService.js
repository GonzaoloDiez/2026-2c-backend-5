import jwt from 'jsonwebtoken'
import { UnauthorizedError } from '../errors/AppError.js'
import { Rol } from '../domains/enums/Rol.js'

const ALGORITMO = 'HS256'

// Firma y verifica los JWT de sesión. El token es stateless: el servidor no guarda sesiones,
// así que cualquier instancia de la API puede validarlo y el cliente puede estar en otro nodo
// (viaja en el header Authorization, no en una cookie).
//
// Payload: sub (id de la cuenta), rol y el id de la entidad que representa la cuenta
// (colectivoId o colaboradorId). El middleware verifica que la cuenta siga activa.
export class TokenService {
  constructor({ secret, expiresIn = '8h' } = {}) {
    this.secret = secret
    this.expiresIn = expiresIn
  }

  firmar(usuario) {
    if (!this.secret) {
      throw new Error('Falta configurar JWT_SECRET')
    }
    const payload = { rol: usuario.rol }
    if (usuario.colectivoId) payload.colectivoId = usuario.colectivoId
    if (usuario.colaboradorId) payload.colaboradorId = usuario.colaboradorId

    return jwt.sign(payload, this.secret, {
      subject: String(usuario.id),
      expiresIn: this.expiresIn,
      algorithm: ALGORITMO
    })
  }

  // Devuelve lo que los middlewares dejan en req.usuario. Cualquier problema con el token
  // (mal formado, firma inválida, vencido) es un 401.
  verificar(token) {
    let payload
    try {
      payload = jwt.verify(token, this.secret, { algorithms: [ALGORITMO] })
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new UnauthorizedError('La sesión venció: volvé a iniciar sesión')
      }
      throw new UnauthorizedError('El token de acceso no es válido')
    }

    const tieneId = (valor) => typeof valor === 'string' && valor.trim().length > 0
    const identidadValida =
      (payload.rol === Rol.COLECTIVO && tieneId(payload.colectivoId) && payload.colaboradorId == null) ||
      (payload.rol === Rol.COLABORADOR && tieneId(payload.colaboradorId) && payload.colectivoId == null)
    if (!identidadValida || !tieneId(payload.sub) || !Number.isFinite(payload.exp)) {
      throw new UnauthorizedError('El token de acceso no es válido')
    }

    return {
      id: payload.sub,
      rol: payload.rol,
      colectivoId: payload.colectivoId ?? null,
      colaboradorId: payload.colaboradorId ?? null
    }
  }
}
