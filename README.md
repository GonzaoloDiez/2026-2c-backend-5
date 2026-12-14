# 2026-2c-mxn-tp-backend-group-5

API REST de **Código a Voluntad** (Desarrollo de Software, UTN FRBA). Grupo 5.

- **Deploy:** https://two026-2c-mxn-tp-backend-group-5.onrender.com
- **Documentación (Swagger):** `/api-docs` (por ejemplo, https://two026-2c-mxn-tp-backend-group-5.onrender.com/api-docs)
- **Flujo de trabajo con Git:** [GIT_FLOW.md](GIT_FLOW.md)

## Correr en local

Requiere Node.js 22 y un MongoDB (local, Atlas o el de Docker).

```bash
npm install
cp .env.example .env   # y completar MONGODB_URI
npm run seed           # carga los datos de ejemplo
npm run dev            # http://localhost:8081
```

| Variable | Para qué |
|---|---|
| `PORT` | Puerto del servidor (3000 si no se indica) |
| `MONGODB_URI` | Conexión a MongoDB |
| `MONGODB_DB_NAME` | Nombre de la base |
| `SEED_ON_START` | `true` borra y recarga los datos al arrancar. No usar en producción |

## Levantar con Docker

Requiere Docker Desktop. Levanta la API y MongoDB, cada uno en su contenedor.

```bash
cp .env.docker.example .env.docker   # y cambiar MONGO_INITDB_ROOT_PASSWORD
docker compose up -d --build
docker compose exec api npm run seed # carga los datos de ejemplo
```

- API: http://localhost:3000 (Swagger en `/api-docs`)
- MongoDB: `mongodb://admin:<clave>@127.0.0.1:27018/?authSource=admin` (solo desde esta máquina)

Los datos quedan en el volumen `mongo-data`. `docker compose down` frena los contenedores y conserva los datos; `docker compose down -v` también borra la base.

## Datos de ejemplo (seed)

`npm run seed` borra y vuelve a cargar habilidades, colectivos, colaboradoras, proyectos con sus perfiles, colaboraciones (algunas anónimas), logros y mensajes, desde `src/repositories/seeds/*.json`. Correrlo dos veces deja los mismos datos.

Si se cambian los índices de un modelo, `node scripts/sync-indexes.js` borra los que ya no están en el schema.

## Tests

```bash
npm test     # tests unitarios de dominio, servicios, middlewares y documentación
npm run lint
```

Los tests de servicios usan repositorios simulados: no necesitan una base. El workflow `CI` corre lint y tests en cada PR.

## Deploy

Render construye la imagen del `Dockerfile` (ver `render.yaml`) y la conecta a MongoDB Atlas. `MONGODB_URI` y `MONGODB_DB_NAME` se cargan en el dashboard de Render; no se versionan.
