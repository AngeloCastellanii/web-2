const { CONCEPT_EFFECT } = require('./constants');

const Validate = class {
  // Map de reglas: "Objeto_metodo" -> función validadora
  constructor() {
    this.validationMap = new Map();
    this.loadRules();
  }

  // Helper: valor vacío (null, undefined o string en blanco)
  isEmpty(value) {
    if (value === null || value === undefined) return true;
    if (String(value).trim() === '') return true;
    return false;
  }

  // Helper: número válido >= 0
  isPositiveNumber(value) {
    const n = Number(value);
    return !isNaN(n) && n >= 0;
  }

  // Helper: exige N params no vacíos (con nombres para el mensaje)
  requireParams(params, minLength, labels) {
    if (!Array.isArray(params) || params.length < minLength) {
      return { ok: false, msg: 'Faltan parámetros requeridos' };
    }
    for (let i = 0; i < minLength; i++) {
      if (this.isEmpty(params[i]) && params[i] !== 0 && params[i] !== false) {
        const label = labels[i] || `parametro_${i + 1}`;
        return { ok: false, msg: `El campo ${label} es obligatorio` };
      }
    }
    return { ok: true };
  }

  // Registra todas las reglas por BO/método
  loadRules() {
    // --- Department ---
    this.validationMap.set('Department_insertDepartment', (params) =>
      this.requireParams(params, 1, ['nombre'])
    );
    this.validationMap.set('Department_updateDepartment', (params) =>
      this.requireParams(params, 2, ['id', 'nombre'])
    );
    this.validationMap.set('Department_deleteDepartment', (params) =>
      this.requireParams(params, 1, ['id'])
    );

    // --- Position ---
    this.validationMap.set('Position_insertPosition', (params) =>
      this.requireParams(params, 1, ['nombre'])
    );
    this.validationMap.set('Position_updatePosition', (params) =>
      this.requireParams(params, 2, ['id', 'nombre'])
    );
    this.validationMap.set('Position_deletePosition', (params) =>
      this.requireParams(params, 1, ['id'])
    );

    // --- Person ---
    this.validationMap.set('Person_insertPerson', (params) =>
      this.requireParams(params, 3, ['nombre', 'apellido', 'cedula'])
    );
    this.validationMap.set('Person_updatePerson', (params) =>
      this.requireParams(params, 4, ['id', 'nombre', 'apellido', 'cedula'])
    );
    this.validationMap.set('Person_deletePerson', (params) =>
      this.requireParams(params, 1, ['id'])
    );

    // --- Employee (también valida que el salario sea número) ---
    this.validationMap.set('Employee_insertEmployee', (params) => {
      const base = this.requireParams(params, 7, [
        'persona',
        'fecha_ingreso',
        'modalidad',
        'salario',
        'periodicidad',
        'departamento',
        'cargo'
      ]);
      if (!base.ok) return base;
      if (!this.isPositiveNumber(params[3])) {
        return { ok: false, msg: 'El salario debe ser un número válido' };
      }
      return { ok: true };
    });
    this.validationMap.set('Employee_updateEmployee', (params) => {
      const base = this.requireParams(params, 7, [
        'id',
        'fecha_ingreso',
        'modalidad',
        'salario',
        'periodicidad',
        'departamento',
        'cargo'
      ]);
      if (!base.ok) return base;
      if (!this.isPositiveNumber(params[3])) {
        return { ok: false, msg: 'El salario debe ser un número válido' };
      }
      return { ok: true };
    });
    this.validationMap.set('Employee_deleteEmployee', (params) =>
      this.requireParams(params, 1, ['id'])
    );

    // --- Concept (efecto debe ser CREDIT o DEBIT) ---
    this.validationMap.set('Concept_insertConcept', (params) => {
      const base = this.requireParams(params, 3, ['nombre', 'efecto', 'categoria']);
      if (!base.ok) return base;
      if (params[1] !== CONCEPT_EFFECT.CREDIT && params[1] !== CONCEPT_EFFECT.DEBIT) {
        return { ok: false, msg: 'El efecto debe ser CREDIT o DEBIT' };
      }
      return { ok: true };
    });
    this.validationMap.set('Concept_updateConcept', (params) => {
      const base = this.requireParams(params, 4, ['id', 'nombre', 'efecto', 'categoria']);
      if (!base.ok) return base;
      if (params[2] !== CONCEPT_EFFECT.CREDIT && params[2] !== CONCEPT_EFFECT.DEBIT) {
        return { ok: false, msg: 'El efecto debe ser CREDIT o DEBIT' };
      }
      return { ok: true };
    });
    this.validationMap.set('Concept_deleteConcept', (params) =>
      this.requireParams(params, 1, ['id'])
    );

    // --- Payroll (CRUD + motor: generate, finalize, payment, etc.) ---
    this.validationMap.set('Payroll_insertPayroll', (params) => {
      if (!Array.isArray(params) || params.length < 5) {
        return { ok: false, msg: 'Faltan parámetros requeridos' };
      }
      if (this.isEmpty(params[0])) return { ok: false, msg: 'El campo fecha_inicio es obligatorio' };
      if (this.isEmpty(params[1])) return { ok: false, msg: 'El campo fecha_fin es obligatorio' };
      if (this.isEmpty(params[4]) && params[4] !== 0) {
        return { ok: false, msg: 'El campo periodicidad es obligatorio' };
      }
      return { ok: true };
    });
    this.validationMap.set('Payroll_updatePayroll', (params) => {
      if (!Array.isArray(params) || params.length < 6) {
        return { ok: false, msg: 'Faltan parámetros requeridos' };
      }
      if (this.isEmpty(params[0]) && params[0] !== 0) {
        return { ok: false, msg: 'El campo id es obligatorio' };
      }
      if (this.isEmpty(params[1])) return { ok: false, msg: 'El campo fecha_inicio es obligatorio' };
      if (this.isEmpty(params[2])) return { ok: false, msg: 'El campo fecha_fin es obligatorio' };
      if (this.isEmpty(params[5]) && params[5] !== 0) {
        return { ok: false, msg: 'El campo periodicidad es obligatorio' };
      }
      return { ok: true };
    });
    this.validationMap.set('Payroll_deletePayroll', (params) =>
      this.requireParams(params, 1, ['id'])
    );
    this.validationMap.set('Payroll_generatePayroll', (params) =>
      this.requireParams(params, 1, ['id'])
    );
    this.validationMap.set('Payroll_getPayrollFull', (params) =>
      this.requireParams(params, 1, ['id'])
    );
    this.validationMap.set('Payroll_addManualDetail', (params) => {
      const base = this.requireParams(params, 4, ['registro', 'concepto', 'cantidad', 'monto']);
      if (!base.ok) return base;
      if (!this.isPositiveNumber(params[2]) || Number(params[2]) <= 0) {
        return { ok: false, msg: 'La cantidad debe ser mayor a 0' };
      }
      if (!this.isPositiveNumber(params[3]) || Number(params[3]) <= 0) {
        return { ok: false, msg: 'El monto debe ser mayor a 0' };
      }
      return { ok: true };
    });
    this.validationMap.set('Payroll_removeDetail', (params) =>
      this.requireParams(params, 1, ['detalle'])
    );
    this.validationMap.set('Payroll_finalizePayroll', (params) =>
      this.requireParams(params, 1, ['id'])
    );
    this.validationMap.set('Payroll_registerPayment', (params) => {
      const base = this.requireParams(params, 2, ['registro', 'fecha_pago']);
      if (!base.ok) return base;
      return { ok: true };
    });

    // --- Loan ---
    this.validationMap.set('Loan_insertLoan', (params) => {
      const base = this.requireParams(params, 5, [
        'empleado',
        'monto_total',
        'saldo',
        'cuota',
        'fecha_inicio'
      ]);
      if (!base.ok) return base;
      if (!this.isPositiveNumber(params[1]) || !this.isPositiveNumber(params[3])) {
        return { ok: false, msg: 'Monto y cuota deben ser números válidos' };
      }
      return { ok: true };
    });
    this.validationMap.set('Loan_updateLoan', (params) => {
      const base = this.requireParams(params, 4, ['id', 'saldo', 'cuota', 'estado']);
      if (!base.ok) return base;
      if (!this.isPositiveNumber(params[1]) || !this.isPositiveNumber(params[2])) {
        return { ok: false, msg: 'Saldo y cuota deben ser números válidos' };
      }
      return { ok: true };
    });
    this.validationMap.set('Loan_deleteLoan', (params) =>
      this.requireParams(params, 1, ['id'])
    );

    // --- Profile / Permission ---
    this.validationMap.set('Profile_findProfile', (params) =>
      this.requireParams(params, 1, ['id'])
    );
    this.validationMap.set('Permission_listPermissionsByProfile', (params) =>
      this.requireParams(params, 1, ['perfil'])
    );
    this.validationMap.set('Permission_grantPermission', (params) =>
      this.requireParams(params, 2, ['perfil', 'metodo'])
    );
    this.validationMap.set('Permission_revokePermission', (params) =>
      this.requireParams(params, 2, ['perfil', 'metodo'])
    );

    log.info(`ValidationMap cargado: ${this.validationMap.size} reglas`);
  }

  // Punto de entrada: busca regla Objeto_metodo; si no hay, deja pasar
  validate(object_de, method_de, params) {
    const rule = this.validationMap.get(object_de + '_' + method_de);
    if (!rule) return { ok: true };
    return rule(params || []);
  }
};

module.exports = Validate;
