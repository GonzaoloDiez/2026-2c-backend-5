// Valida req.query con un schema de Zod. Si es inválido, parse() lanza un ZodError
// que el ErrorHandler traduce a 400. Si es válido, deja el resultado en req.consulta.
export const QueryValidator = (schema) => (req, res, next) => {
  req.consulta = schema.parse(req.query)
  next()
}
