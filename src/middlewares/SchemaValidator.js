// Valida req.body con un schema de Zod. Si es inválido, parse() lanza un ZodError
// que el ErrorHandler traduce a 400. Si es válido, deja el resultado en req.json.
export const SchemaValidator = (schema) => (req, res, next) => {
  req.json = schema.parse(req.body)
  next()
}
