import { Usuario } from '../domains/Usuario.js'
import { Rol } from '../domains/enums/Rol.js'
import { ConflictError, NotFoundError, UnauthorizedError } from '../errors/AppError.js'

const CREDENCIALES_INVALIDAS = 'Email o contraseña incorrectos'

export class AuthService {
  // avisarColaboradoraNueva(colaborador): opcional, le avisa qué perfiles abiertos coinciden con sus habilidades.
  constructor(usuarioRepository, colectivoService, colaboradorService, passwordService, tokenService, avisarColaboradoraNueva = null) {
    this.usuarioRepository = usuarioRepository
    this.colectivoService = colectivoService
    this.colaboradorService = colaboradorService
    this.passwordService = passwordService
    this.tokenService = tokenService
    this.avisarColaboradoraNueva = avisarColaboradoraNueva
  }

  toDTO(usuario) {
    return {
      id: String(usuario.id ?? usuario._id),
      email: usuario.email,
      rol: usuario.rol,
      colectivoId: usuario.colectivoId,
      colaboradorId: usuario.colaboradorId
    }
  }

  // Lo que devuelven el registro y el login: el token y los datos de la cuenta.
  sesionDe(usuario) {
    const dto = this.toDTO(usuario)
    return { token: this.tokenService.firmar(dto), usuario: dto }
  }

  registrarColectivo({ email, password, nombre, descripcion, ubicacion, tipo }) {
    return this.validarEmailLibre(email)
      .then(() => this.colectivoService.create(nombre, descripcion, ubicacion, tipo))
      .then((colectivo) =>
        this.crearCuenta(
          { email, password, rol: Rol.COLECTIVO, colectivo: String(colectivo.id) },
          () => this.colectivoService.delete(String(colectivo.id))
        ).then((usuario) => ({ ...this.sesionDe(usuario), colectivo }))
      )
  }

  registrarColaborador({ email, password, ...datosColaborador }) {
    return this.validarEmailLibre(email)
      .then(() => this.colaboradorService.create(datosColaborador))
      .then((colaborador) =>
        this.crearCuenta(
          { email, password, rol: Rol.COLABORADOR, colaborador: colaborador.id },
          () => this.colaboradorService.delete(colaborador.id)
        ).then((usuario) => ({ ...this.sesionDe(usuario), colaborador }))
      )
      .then((sesion) =>
        Promise.resolve(this.avisarColaboradoraNueva?.(sesion.colaborador))
          .catch(() => {})
          .then(() => sesion)
      )
  }

  validarEmailLibre(email) {
    return this.usuarioRepository
      .existeEmail(Usuario.normalizarEmail(email))
      .then((existe) => {
        if (existe) {
          throw new ConflictError('Ya existe una cuenta con ese email')
        }
      })
  }

  crearCuenta({ password, ...datos }, deshacerEntidad) {
    return this.passwordService
      .hashear(password)
      .then((passwordHash) => this.usuarioRepository.create(new Usuario({ ...datos, passwordHash })))
      .catch((error) =>
        deshacerEntidad()
          .catch(() => {})
          .then(() => {
            if (error.code === 11000) {
              throw new ConflictError('Ya existe una cuenta con ese email')
            }
            throw error
          })
      )
  }

  // LOGIN

  login({ email, password }) {
    return this.usuarioRepository
      .findByEmailConPassword(Usuario.normalizarEmail(email))
      .then((usuario) => {
        if (!usuario) {
          throw new UnauthorizedError(CREDENCIALES_INVALIDAS)
        }
        return this.passwordService.coincide(password, usuario.passwordHash).then((coincide) => {
          if (!coincide) {
            throw new UnauthorizedError(CREDENCIALES_INVALIDAS)
          }
          return this.validarEntidadActiva(usuario)
        })
      })
      .then((usuario) => this.sesionDe(usuario))
  }

  // GET /auth/me: los datos de la cuenta del token. Si la cuenta o su entidad ya no
  // existen, el token deja de servir (401) aunque no haya vencido.
  me(usuarioId) {
    return this.usuarioRepository
      .findById(usuarioId)
      .then((usuario) => {
        if (!usuario) {
          throw new UnauthorizedError('La cuenta del token ya no existe')
        }
        return this.validarEntidadActiva(usuario)
      })
      .then((usuario) => this.toDTO(usuario))
  }

  // Un colectivo o una colaboradora dados de baja no pueden iniciar sesión.
  validarEntidadActiva(usuario) {
    const buscarEntidad = {
      [Rol.COLECTIVO]: () => this.colectivoService.findById(usuario.colectivoId),
      [Rol.COLABORADOR]: () => this.colaboradorService.findById(usuario.colaboradorId)
    }[usuario.rol]

    if (!buscarEntidad) throw new UnauthorizedError('La cuenta no tiene un rol válido')
    return buscarEntidad()
      .then(() => usuario)
      .catch((error) => {
        if (error instanceof NotFoundError) {
          throw new UnauthorizedError('La cuenta está dada de baja')
        }
        throw error
      })
  }
}
