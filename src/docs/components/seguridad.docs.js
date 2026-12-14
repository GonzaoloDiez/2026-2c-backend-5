// Esquema de seguridad que declaran las rutas privadas (definido en openapi.js como bearerAuth).
// Vive en components/ y no en paths/auth.docs.js para que auth.docs.js pueda importar los
// schemas de respuesta de colectivos y colaboradores sin generar una dependencia circular.
export const conToken = [{ bearerAuth: [] }]
