# Sistema de Nómina

Backend Node + frontend React. Session, Security, Reflex, ValidationMap y motor de nómina (generar, finalizar, pagar).

Guía para entender el código: [`EXPLICACION_PROYECTO.md`](./EXPLICACION_PROYECTO.md).

## Estructura

- `schema.dbml` / `schmema.dbml` — modelado de datos
- `backend/` — API Node + PostgreSQL
- `frontend/` — React + Vite

## Requisitos

- Node.js + pnpm
- PostgreSQL local

## Configuración (secretos)

Los passwords **no** van en el repo.

```bash
cd backend
copy config.example.json config.local.json
```

Edita `backend/config.local.json` y pon tu password de Postgres (ese archivo está en `.gitignore`).

También puedes usar la variable `PGPASSWORD`.

## Base de datos

Recrear limpio (recomendado):

```bash
createdb -U postgres payroll
psql -U postgres -d payroll -f backend/sql/schema.sql
psql -U postgres -d payroll -f backend/sql/seed.sql
```

Opcional (roles de Postgres para conexiones directas):

```bash
psql -U postgres -d payroll -f backend/sql/roles.sql
```

Si ya tenías la BD del MVP anterior y no quieres recrearla:

```bash
psql -U postgres -d payroll -f backend/sql/patch_payroll_engine.sql
```

## Backend

```bash
cd backend
pnpm install
pnpm start
```

API: `http://localhost:8000`

## Frontend

```bash
cd frontend
pnpm install
pnpm dev
```

App: `http://localhost:5173`

## Usuarios para iniciar sesión

Hay **3 usuarios** de prueba (creados en `backend/sql/seed.sql`):

| # | Rol | Correo | Contraseña | Qué puede hacer |
|---|-----|--------|------------|-----------------|
| 1 | Admin | `admin@payroll.local` | `admin123` | Todo + perfiles/permisos |
| 2 | HR | `hr@payroll.local` | `hr123` | Nómina y catálogos (sin permisos) |
| 3 | Empleado | `empleado@payroll.local` | `emp123` | Solo lectura |

## Datos demo incluidos

Tras cargar `seed.sql` tendrás, entre otros:

- 5 departamentos y 6 cargos
- 7 empleados (varios sueldos; la mayoría mensuales)
- 3 préstamos activos + 1 cerrado
- 2 nóminas en borrador (mensuales); abre la de diciembre y pulsa **Generar recibos**

## Flujo de nómina

1. Crear borrador (fechas + periodicidad) o usar la demo de diciembre
2. Abrir la nómina → **Generar recibos** (salario, SSO %, cuotas de préstamo)
3. Agregar conceptos manuales (bono, horas extra, etc.)
4. **Finalizar** (congela y descuenta saldo de préstamos)
5. **Registrar pago** por empleado
