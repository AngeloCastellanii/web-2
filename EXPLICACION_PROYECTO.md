# Guía del sistema de nómina

Documento corto para entender el proyecto sin leerlo entero.  
Idea central: **una sola puerta de API** (`/proccess`) y un framework de 4 piezas (Session, Security, Reflex, Validate) que despacha a los BO.

La UI **no** decide con `profile_id === 1`. Usa la lista de permisos reales que vienen del backend.

---

## 1. Qué es

App de nómina universitaria:

- **Backend:** Node + Express + PostgreSQL  
- **Frontend:** React + Vite  
- **Patrón:** objeto + método + permisos por perfil (estilo curso)

Hay **3 usuarios** demo (ver `README.md`): Admin, HR y Empleado.  
El seed también trae departamentos, cargos, empleados, préstamos y nóminas borrador de prueba.

---

## 2. Mapa del repo

```
web 2/
├── schema.dbml                 → modelo conceptual
├── EXPLICACION_PROYECTO.md      → esta guía
├── backend/
│   ├── PlainServer.js          → arranque + rutas
│   ├── Session.js              → login / sesión /me
│   ├── Security.js             → permisos + ejecución
│   ├── Reflex.js               → carga de BO
│   ├── Validate.js             → reglas de params
│   ├── constants.js            → DRAFT, CREDIT, etc. (sin strings sueltos)
│   ├── DBComponent.js          → SQL (+ transacciones)
│   ├── Querys.json             → sentencias SQL
│   ├── Log.js                  → logs
│   ├── BO/                     → 10 business objects
│   └── sql/                    → schema, seed, patch, roles
└── frontend/src/
    ├── api.js                  → fetch al backend
    ├── constants.js            → mismos estados/efectos del dominio
    ├── AuthContext.jsx         → usuario + permissions[] + can()
    ├── App.jsx                 → rutas
    ├── components/Layout.jsx   → menú según permisos
    └── pages/                  → pantallas
```

---

## 3. Arranque (qué se crea y en qué orden)

Archivo: `backend/PlainServer.js`

| Paso | Qué hace |
|------|----------|
| Carga config | `config.json` + `config.local.json` |
| Globals | `query`, `db`, `log`, `valid`, `reflex` |
| Sesión + seguridad | `sess`, `sec` (`sec` = instancia de Security) |
| Rutas | `/`, `/proccess`, `/login`, `/logout`, `/me` |
| Listen | `sec.loadPermission()` y abre el puerto |

- `new Reflex()` lee `BO/*.js` → `classMap` en RAM  
- `sec.loadPermission()` copia permisos de BD → `permissionMethod` Map  

---

## 4. Flujo de un request de negocio

```
Frontend (api.proccess)
    → POST /proccess
        → ¿hay sesión?          PlainServer
        → arma ctx (profile_id desde sesión)
        → sec.exeMethod(ctx)    Security
              1) permiso
              2) Validate
              3) Reflex.getClass
              4) new BO({ db, query, sec }) + method.apply
              5) res.json
```

Body típico:

```json
{ "object_de": "Employee", "method_de": "listEmployees", "params": [] }
```

`profile_id` **no** lo manda el cliente: lo pone el server desde la sesión.

---

## 5. Las 4 piezas del framework

### Session — `backend/Session.js`

| Método | Rol |
|--------|-----|
| `login` | autentica, crea sesión, responde user + **permissions[]** |
| `authenticate` | SQL con email/password (+ `profile_name`) |
| `createSession` | guarda `sessionObj` (incluye `profile_id` y `profile_name`) |
| `me` | “¿quién soy?” → usuario de sesión + permissions actualizados |
| `logout` | destruye la sesión |

`/me` se usa al recargar la app para recuperar sesión sin volver a pedir la contraseña.

### Security — `backend/Security.js`

| Método | Rol |
|--------|-----|
| `loadPermission` | BD → Map `Objeto_metodo_perfil` |
| `listMethodsForProfile` | lista `Objeto_metodo` de un perfil (para el front) |
| `getPermission` | ¿puede este request? |
| `exeMethod` | autoriza, valida, refleja, ejecuta |

Al instanciar un BO pasa `sec: this` para que Permission recargue permisos **sin** usar `global.sec`.

### Reflex — `backend/Reflex.js`

Carga BO al arrancar. `getClass("Employee")` saca la clase del Map.  
No cachea datos de nómina: solo clases.

### Validate — `backend/Validate.js`

Reglas `Objeto_metodo`. Si no hay regla → deja pasar.  
Usa constantes de efecto (`CREDIT`/`DEBIT`) desde `constants.js`.

### DBComponent

- `query` → SQL  
- `withTransaction` → BEGIN/COMMIT/ROLLBACK (nómina)

---

## 6. Los 10 BO (`backend/BO/`)

Reciben `{ db, query }` (Permission también `sec`).

| # | BO | Qué hace |
|---|----|----------|
| 1 | Department | Departamentos |
| 2 | Position | Cargos |
| 3 | PayFrequency | Periodicidad |
| 4 | Person | Personas |
| 5 | Employee | Empleado + salario + depto + cargo |
| 6 | Concept | Conceptos de pago/descuento |
| 7 | Loan | Préstamos |
| 8 | Payroll | Motor de nómina |
| 9 | Profile | Perfiles |
| 10 | Permission | list / grant / revoke (+ `this.sec.loadPermission()`) |

---

## 7. Flujo de nómina

`backend/BO/Payroll.js` + `frontend/src/pages/PayrollDetail.jsx`  
Estados desde `constants`: `DRAFT` / `FINALIZED`.

```
1. insertPayroll      → cabecera borrador
2. generatePayroll    → entries + details (salario, SSO %, préstamos)
3. addManualDetail    → bonos / horas extra
4. finalizePayroll    → FINALIZED + baja saldo préstamos
5. registerPayment    → pago del neto
```

Tablas: `payroll`, `payroll_entry`, `payroll_detail`, `payment`.

---

## 8. Frontend y permisos dinámicos

| Pieza | Rol |
|-------|-----|
| `api.js` | `login`, `logout`, `me`, `proccess` |
| `AuthContext.jsx` | guarda `user.permissions`; expone `can(objeto, método)` |
| `Layout.jsx` | menú solo si `can('X', 'list...')` |
| Páginas | formularios/botones según `can('X', 'insert...')` etc. |
| `constants.js` | mismos estados/efectos que el backend |

Ejemplo:

```js
can('Payroll', 'generatePayroll')  // true/false según BD
```

`canWrite` / `isAdmin` en el front **se derivan** de permisos (ej. tener `insert` o `grantPermission`), no de IDs fijos.

Tras grant/revoke, `Permissions.jsx` llama `refreshUser()` para actualizar el menú/sesión.

---

## 9. Datos y permisos en BD

- `schema.sql` → tablas + vistas  
- `seed.sql` → perfiles, usuarios, catálogos, empleados demo, préstamos, nóminas borrador, métodos y permisos  

Cadena: `object` → `method` → `permission` (por perfil) → al arrancar va al Map de Security → al login/`/me` viaja al front.

Perfiles tipicos del seed:

1. **Admin** → casi todo  
2. **HR** → negocio, sin administrar Profile/Permission  
3. **Empleado** → list/find (+ ver detalle de nómina)

---

## 10. Cómo se comunican

```
[React] api.login / api.me ──► Session ──► user + permissions[]
[React] api.proccess
     ▼
[PlainServer] ──sesión──► Session
     ▼
[Security] Map permisos
     ├── Validate
     ├── Reflex → BO({ db, query, sec })
     └── DBComponent → PostgreSQL
              ▲
         Querys.json
```

---

## 11. Preguntas típicas de clase

1. **¿Cómo entra un request?** → `/proccess` + `Security.exeMethod`  
2. **¿Dónde se registran los BO?** → `Reflex.loadClasses` → `classMap`  
3. **¿Dónde viven los permisos en memoria?** → `Security.permissionMethod`  
4. **¿Cómo sabe el front qué mostrar?** → `permissions[]` + `can()` (no `profile_id === 1`)  
5. **¿Qué es `/me`?** → “quién soy” en la sesión actual  
6. **¿Qué es `sec` / `this.sec`?** → la instancia de Security inyectada al BO  
7. **¿Cómo se calcula la nómina?** → `generatePayroll` / `finalizePayroll`  

---

## 12. Cómo levantarlo

Ver `README.md` (BD, `pnpm start`, `pnpm dev`, usuarios demo).
