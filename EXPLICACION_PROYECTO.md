# Guía del sistema de nómina

Documento corto para entender el proyecto sin leerlo entero.  
Idea central: **una sola puerta de API** (`/proccess`) y un framework de 4 piezas (Session, Security, Reflex, Validate) que despacha a los BO.

---

## 1. Qué es

App de nómina universitaria:

- **Backend:** Node + Express + PostgreSQL  
- **Frontend:** React + Vite  
- **Patrón:** objeto + método + permisos por perfil (estilo curso)

Hay **3 usuarios** demo (ver `README.md`): Admin, HR y Empleado.

---

## 2. Mapa del repo

```
web 2/
├── schema.dbml              → modelo conceptual
├── backend/
│   ├── PlainServer.js       → arranque + rutas
│   ├── Session.js           → login / sesión
│   ├── Security.js          → permisos + ejecución
│   ├── Reflex.js            → carga de BO
│   ├── Validate.js          → reglas de params
│   ├── DBComponent.js       → SQL (+ transacciones)
│   ├── Querys.json          → sentencias SQL
│   ├── Log.js               → logs
│   ├── BO/                  → 10 business objects
│   └── sql/                 → schema, seed, patch, roles
└── frontend/src/
    ├── api.js               → fetch al backend
    ├── AuthContext.jsx      → usuario + canWrite
    ├── App.jsx              → rutas
    └── pages/               → pantallas
```

---

## 3. Arranque (qué se crea y en qué orden)

Archivo: `backend/PlainServer.js`

| Paso | Líneas | Qué hace |
|------|--------|----------|
| Carga config | 29–39 | `config.json` + `config.local.json` |
| Globals | 40–44 | `query`, `db`, `log`, `valid`, `reflex` |
| Sesión + seguridad | 48–49 | `sess`, `sec` |
| Rutas | 61–88 | `/`, `/proccess`, `/login`, `/logout`, `/me` |
| Listen | 90–101 | carga permisos y abre el puerto |

Al crear `new Reflex()` (línea 44) se leen todos los `.js` de `BO/` y quedan en memoria.  
Al hacer `sec.loadPermission()` (línea 91) se cargan los permisos de BD a un `Map`.

---

## 4. Flujo de un request de negocio

```
Frontend (api.proccess)
    → POST /proccess
        → ¿hay sesión?          PlainServer 64–68
        → arma ctx              PlainServer 69–78
        → sec.exeMethod(ctx)    Security 24–54
              1) permiso        getPermission 19–22
              2) validación     valid.validate
              3) clase BO       reflex.getClass
              4) new + apply    instancia y método
              5) res.json       respuesta al cliente
```

El body siempre luce así:

```json
{ "object_de": "Employee", "method_de": "listEmployees", "params": [] }
```

`profile_id` **no** viene del cliente: lo pone el server desde la sesión (línea 72).

---

## 5. Las 4 piezas del framework

### Session — `backend/Session.js`

| Método | Líneas | Rol |
|--------|--------|-----|
| `login` | 28–51 | recibe user/pw → autentica → crea sesión |
| `authenticate` | 60–67 | SQL en `Querys.json` → Session.authenticate |
| `createSession` | 9–17 | guarda `sessionObj` (incluye `profile_id`) |
| `sessionExist` | 5–7 | ¿hay sesión? |
| `me` / `logout` | 53–58 / 19–26 | estado actual / destruir |

### Security — `backend/Security.js`

| Método | Líneas | Rol |
|--------|--------|-----|
| `loadPermission` | 6–17 | BD → `permissionMethod` Map |
| `getPermission` | 19–22 | clave `objeto_método_perfil` |
| `exeMethod` | 24–54 | autoriza, valida, refleja, ejecuta |

### Reflex — `backend/Reflex.js`

| Método | Líneas | Rol |
|--------|--------|-----|
| `loadClasses` | 10–27 | escanea `BO/*.js` → `classMap.set(nombre, clase)` |
| `getClass` | 29–31 | busca clase por nombre |

No cachea datos de nómina: solo **clases** en RAM.

### Validate — `backend/Validate.js`

Mapa de reglas `Objeto_metodo` → función.  
Si no hay regla para ese método, deja pasar (`validate`, ~línea 186).  
Se usa desde Security línea 29.

### DBComponent — `backend/DBComponent.js`

- `query` → SQL normal  
- `withTransaction` → BEGIN/COMMIT/ROLLBACK (lo usa el motor de nómina)

---

## 6. Los 10 BO (carpeta `backend/BO/`)

Todos reciben `{ db, query }` en el constructor y ejecutan SQL de `Querys.json`.

| # | BO | Qué hace | Métodos principales |
|---|----|----------|---------------------|
| 1 | **Department** | Departamentos | list / find / insert / update / delete |
| 2 | **Position** | Cargos | igual CRUD |
| 3 | **PayFrequency** | Periodicidad (semanal, quincenal, mensual) | list / find |
| 4 | **Person** | Personas (cédula, nombre) | CRUD |
| 5 | **Employee** | Empleado = persona + salario + depto + cargo | CRUD |
| 6 | **Concept** | Conceptos de pago/descuento | CRUD |
| 7 | **Loan** | Préstamos y cuotas | CRUD (delete = cerrar/pagar) |
| 8 | **Payroll** | Motor de nómina | ver sección 7 |
| 9 | **Profile** | Perfiles (Admin, HR, Employee) | list / find |
| 10 | **Permission** | Ver/otorgar/quitar permisos | listMethods, grant, revoke |

**9 de 10** son CRUD parecidos. El especial es **Payroll**.

Cuando Permission cambia un permiso, recarga el Map:

- `grantPermission` / `revokePermission` → llaman `sec.loadPermission()`  
  (`backend/BO/Permission.js`, ~líneas 19 y 27)

---

## 7. Flujo de nómina (lo importante)

Archivo: `backend/BO/Payroll.js`  
Pantalla: `frontend/src/pages/PayrollDetail.jsx`

```
1. insertPayroll     → cabecera DRAFT
2. generatePayroll   → crea payroll_entry + payroll_detail
                      (salario, SSO %, cuotas préstamo)
3. addManualDetail   → bonos / horas extra (opcional)
4. finalizePayroll   → status FINALIZED + baja saldo préstamos
5. registerPayment   → registra pago del neto por empleado
```

Tablas involucradas:

- `payroll` → período  
- `payroll_entry` → un recibo por empleado  
- `payroll_detail` → líneas (concepto + monto; `loan_id` si es cuota)  
- `payment` → pago real  

`getPayrollFull` arma cabecera + entradas + detalles + pagos + totales.

---

## 8. Frontend (cómo habla con el backend)

| Archivo | Rol |
|---------|-----|
| `api.js` | `login`, `logout`, `me`, `proccess(object, method, params)` |
| `AuthContext.jsx` | guarda usuario; `canWrite` (Admin/HR); `isAdmin` |
| `App.jsx` | rutas protegidas |
| `Layout.jsx` | menú; Perfiles/Permisos solo Admin |
| `pages/*` | cada pantalla llama `proccess('BO', 'metodo', [...])` |

Ejemplo: listar empleados = `proccess('Employee', 'listEmployees', [])`.

---

## 9. Datos y permisos

- `backend/sql/schema.sql` → tablas + vistas (`v_profile_permission`, etc.)  
- `backend/sql/seed.sql` → perfiles, usuarios, conceptos, métodos, permisos, empleados demo  
- Permisos en BD: `object` → `method` → `permission` (por `profile_id`)  
- Al arrancar, eso se copia a `Security.permissionMethod`

Perfiles:

1. **Admin** → todo  
2. **HR** → negocio, sin Profile/Permission  
3. **Empleado** → list/find (+ ver detalle de nómina)

---

## 10. Cómo se comunican (resumen visual)

```
[React pages]
     │  api.proccess
     ▼
[PlainServer] ──sesión──► [Session]
     │
     ▼
[Security] ──permiso──► Map en memoria
     │
     ├──► [Validate] reglas
     ├──► [Reflex]   classMap → BO
     └──► [BO] ──SQL──► [DBComponent] ──► PostgreSQL
              ▲
              └── textos SQL en Querys.json
```

---

## 11. Dónde mirar si te preguntan en clase

1. **“¿Cómo entra un request?”** → `PlainServer.js` 64–79 + `Security.js` 24–47  
2. **“¿Dónde se registran los BO?”** → `Reflex.js` 10–27 (`classMap.set`)  
3. **“¿Dónde se crean permisos en memoria?”** → `Security.js` 6–17  
4. **“¿Cómo se calcula la nómina?”** → `Payroll.js` → `generatePayroll` / `finalizePayroll`  
5. **“¿El front tiene muchas rutas de API?”** → No: casi todo pasa por `/proccess`

---

## 12. Cómo levantarlo

Ver `README.md` (BD, `pnpm start` en backend, `pnpm dev` en frontend, usuarios demo).
