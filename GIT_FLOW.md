# Git & GitHub Flow

## Ramas principales

- **main** → versiones estables del sistema
- **dev** → rama de integración del equipo

> ⚠️ Está prohibido hacer push directo a `dev` o `main`. Todo cambio entra exclusivamente por PR.

## Estructura

```
main
  └── dev
       ├── feature/funcionalidad-1
       ├── feature/funcionalidad-2
       └── feature/funcionalidad-3
```

## Ciclo de desarrollo

### 1. Crear rama de funcionalidad

Siempre partir desde `dev` actualizado:

```bash
git checkout dev
git pull
git checkout -b feature/nombre-de-la-funcionalidad
```

> Las ramas representan funcionalidades, no desarrolladores.

### 2. Desarrollar y publicar

```bash
git add .
git commit -m "descripción del cambio"
git push origin feature/nombre-de-la-funcionalidad
```

### 3. Pull Request → dev

Una vez finalizada la funcionalidad, abrir PR desde la rama feature hacia `dev`.

Reglas del PR:
- Requiere mínimo **1 aprobación** de cualquier integrante del equipo
- El merge se hace con **squash** (todos los commits de la rama quedan como uno solo en `dev`)
- La rama feature se **elimina** luego del merge

### 4. Merge a dev

Luego de la aprobación, la funcionalidad se incorpora a `dev` como un único commit.

### 5. Pull Request → main

Cuando `dev` alcanza un estado estable, abrir PR desde `dev` hacia `main`.

Reglas del PR:
- Requiere mínimo **1 aprobación** de cualquier integrante del equipo
- El merge se hace con **squash**

## Flujo de hotfix (corrección urgente en producción)

Un **hotfix** resuelve un error crítico que ya está en `main` (producción) y no puede esperar al ciclo normal de `dev`. A diferencia de una feature, **parte de `main`**, no de `dev`.

### 1. Crear la rama desde main actualizado

```bash
git checkout main
git pull
git checkout -b hotfix/descripcion-del-problema
```

### 2. Corregir y publicar

```bash
git add .
git commit -m "fix: descripción del arreglo"
git push origin hotfix/descripcion-del-problema
```

### 3. Pull Request → main

Abrir PR desde la rama hotfix hacia `main` (prioritario).

Reglas del PR:
- Requiere mínimo **1 aprobación** de cualquier integrante del equipo
- El merge se hace con **squash**
- La rama hotfix se **elimina** luego del merge

### 4. Reintegrar a dev

Luego de mergear a `main`, el mismo arreglo debe llevarse a `dev` para que no se pierda en la próxima integración. Se abre un PR adicional desde `main` (o desde la rama hotfix) hacia `dev`.

> ⚠️ Un hotfix **siempre** termina aplicado en `main` **y** en `dev`.

## Convenciones de nombrado

| Tipo | Formato | Ejemplo |
|---|---|---|
| Funcionalidad | `feature/nombre` | `feature/registro-colaborador` |
| Fix puntual | `fix/nombre` | `fix/validacion-email` |
| Hotfix (producción) | `hotfix/nombre` | `hotfix/error-login` |

## Flujo completo

```
feature/* ──► dev ──► main
hotfix/*  ──► main ──► dev
```