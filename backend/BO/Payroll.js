const {
  PAYROLL_STATUS,
  CONCEPT_EFFECT,
  CONCEPT_CATEGORY,
  CALC_TYPE,
  PAYMENT_METHOD
} = require('../constants');

const Payroll = class {
  constructor(deps) {
    this.db = deps.db;
    this.query = deps.query;
  }

  roundMoney(value) {
    return Math.round(Number(value) * 100) / 100;
  }

  async listPayrolls() {
    const r = await this.db.query(this.query.Payroll.listPayrolls, []);
    if (r === false) return { msg: 'Error al listar nóminas', err: 'error sql' };
    return { msg: 'ok', data: r };
  }

  async findPayroll(id) {
    const r = await this.db.query(this.query.Payroll.findPayroll, [id]);
    if (r === false) return { msg: 'Error al buscar nómina', err: 'error sql' };
    if (!r.length) return { msg: 'Nómina no encontrada', err: 'no encontrado' };
    return { msg: 'ok', data: r[0] };
  }

  async insertPayroll(startDate, endDate, payDate, status, payFrequencyId, notes) {
    const r = await this.db.query(this.query.Payroll.insertPayroll, [
      startDate,
      endDate,
      payDate || null,
      status || PAYROLL_STATUS.DRAFT,
      payFrequencyId,
      notes || null
    ]);
    if (r === false) return { msg: 'Error al crear nómina', err: 'error sql' };
    if (!r.length) return { msg: 'Nómina no encontrada', err: 'no encontrado' };
    return { msg: 'Nómina creada', data: r[0] };
  }

  async updatePayroll(id, startDate, endDate, payDate, _status, payFrequencyId, notes) {
    const r = await this.db.query(this.query.Payroll.updatePayroll, [
      id,
      startDate,
      endDate,
      payDate || null,
      PAYROLL_STATUS.DRAFT,
      payFrequencyId,
      notes || null
    ]);
    if (r === false) return { msg: 'Error al actualizar nómina', err: 'error sql' };
    if (!r.length) {
      return { msg: 'Nómina no encontrada o no es borrador', err: 'no encontrado' };
    }
    return { msg: 'Nómina actualizada', data: r[0] };
  }

  async deletePayroll(id) {
    try {
      const deleted = await this.db.withTransaction(async (q) => {
        const payroll = await q(this.query.Payroll.findPayroll, [id]);
        if (!payroll.length) {
          const err = new Error('Nómina no encontrada');
          err.code = 'not_found';
          throw err;
        }
        if (payroll[0].status !== PAYROLL_STATUS.DRAFT) {
          const err = new Error('Solo se pueden eliminar nóminas en borrador');
          err.code = 'invalid';
          throw err;
        }
        await q(this.query.Payroll.deletePaymentsByPayroll, [id]);
        await q(this.query.Payroll.deleteDetailsByPayroll, [id]);
        await q(this.query.Payroll.deleteEntriesByPayroll, [id]);
        const r = await q(this.query.Payroll.deletePayroll, [id]);
        if (!r.length) {
          const err = new Error('Nómina no encontrada o no es borrador');
          err.code = 'not_found';
          throw err;
        }
        return r[0];
      });
      return { msg: 'Nómina eliminada', data: deleted };
    } catch (ex) {
      return { msg: ex.message || 'Error al eliminar nómina', err: ex.code || 'error' };
    }
  }

  async recalcEntry(q, entryId) {
    const details = await q(this.query.Payroll.listDetailsByEntry, [entryId]);
    let earnings = 0;
    let deductions = 0;
    details.forEach((d) => {
      const amount = Number(d.amount) || 0;
      if (d.effect === CONCEPT_EFFECT.CREDIT) earnings += amount;
      else deductions += amount;
    });
    earnings = this.roundMoney(earnings);
    deductions = this.roundMoney(deductions);
    const net = this.roundMoney(earnings - deductions);
    const updated = await q(this.query.Payroll.updateEntryTotals, [
      entryId,
      earnings,
      deductions,
      net
    ]);
    return updated[0];
  }

  calcConceptAmount(concept, employee) {
    const base = Number(employee.base_salary) || 0;
    if (
      concept.category === CONCEPT_CATEGORY.BASE_SALARY ||
      concept.calc_type === CALC_TYPE.FIXED_AMOUNT
    ) {
      if (concept.calc_value !== null && concept.calc_value !== undefined) {
        return this.roundMoney(concept.calc_value);
      }
      return this.roundMoney(base);
    }
    if (concept.calc_type === CALC_TYPE.PERCENT_SALARY) {
      return this.roundMoney(base * Number(concept.calc_value || 0));
    }
    return 0;
  }

  async generatePayroll(payrollId) {
    try {
      const result = await this.db.withTransaction(async (q) => {
        const payrollRows = await q(this.query.Payroll.findPayroll, [payrollId]);
        if (!payrollRows.length) {
          const err = new Error('Nómina no encontrada');
          err.code = 'not_found';
          throw err;
        }
        const payroll = payrollRows[0];
        if (payroll.status !== PAYROLL_STATUS.DRAFT) {
          const err = new Error('Solo se puede generar una nómina en borrador');
          err.code = 'invalid';
          throw err;
        }

        const employees = await q(this.query.Payroll.listEmployeesForPayroll, [
          payroll.pay_frequency_id
        ]);
        if (!employees.length) {
          const err = new Error('No hay empleados activos con esa periodicidad');
          err.code = 'empty';
          throw err;
        }

        const concepts = await q(this.query.Payroll.listAutomaticConcepts, []);
        const loanConceptRows = await q(this.query.Payroll.findLoanConcept, []);
        const loanConcept = loanConceptRows[0] || null;

        await q(this.query.Payroll.deletePaymentsByPayroll, [payrollId]);
        await q(this.query.Payroll.deleteDetailsByPayroll, [payrollId]);
        await q(this.query.Payroll.deleteEntriesByPayroll, [payrollId]);

        const entries = [];
        for (const employee of employees) {
          const entryRows = await q(this.query.Payroll.insertEntry, [
            payrollId,
            employee.employee_id
          ]);
          const entry = entryRows[0];

          for (const concept of concepts) {
            if (concept.category === CONCEPT_CATEGORY.LOAN) continue;
            const amount = this.calcConceptAmount(concept, employee);
            if (amount <= 0) continue;
            await q(this.query.Payroll.insertDetail, [
              entry.payroll_entry_id,
              concept.concept_id,
              1,
              amount,
              null
            ]);
          }

          if (loanConcept) {
            const loans = await q(this.query.Payroll.listActiveLoansByEmployee, [
              employee.employee_id
            ]);
            for (const loan of loans) {
              const amount = this.roundMoney(
                Math.min(Number(loan.installment), Number(loan.remaining_balance))
              );
              if (amount <= 0) continue;
              await q(this.query.Payroll.insertDetail, [
                entry.payroll_entry_id,
                loanConcept.concept_id,
                1,
                amount,
                loan.loan_id
              ]);
            }
          }

          const totals = await this.recalcEntry(q, entry.payroll_entry_id);
          entries.push(totals);
        }

        return { payroll_id: payrollId, entries: entries.length };
      });
      return { msg: `Nómina generada para ${result.entries} empleado(s)`, data: result };
    } catch (ex) {
      return { msg: ex.message || 'Error al generar nómina', err: ex.code || 'error' };
    }
  }

  async getPayrollFull(payrollId) {
    const payrollRows = await this.db.query(this.query.Payroll.findPayroll, [payrollId]);
    if (payrollRows === false) return { msg: 'Error al buscar nómina', err: 'error sql' };
    if (!payrollRows.length) return { msg: 'Nómina no encontrada', err: 'no encontrado' };

    const [entries, details, payments] = await Promise.all([
      this.db.query(this.query.Payroll.listEntriesByPayroll, [payrollId]),
      this.db.query(this.query.Payroll.listDetailsByPayroll, [payrollId]),
      this.db.query(this.query.Payroll.listPaymentsByPayroll, [payrollId])
    ]);
    if (entries === false || details === false || payments === false) {
      return { msg: 'Error al cargar detalle de nómina', err: 'error sql' };
    }

    const detailsByEntry = new Map();
    details.forEach((d) => {
      if (!detailsByEntry.has(d.payroll_entry_id)) detailsByEntry.set(d.payroll_entry_id, []);
      detailsByEntry.get(d.payroll_entry_id).push(d);
    });
    const paymentsByEntry = new Map();
    payments.forEach((p) => {
      if (!paymentsByEntry.has(p.payroll_entry_id)) paymentsByEntry.set(p.payroll_entry_id, []);
      paymentsByEntry.get(p.payroll_entry_id).push(p);
    });

    const fullEntries = entries.map((e) => ({
      ...e,
      details: detailsByEntry.get(e.payroll_entry_id) || [],
      payments: paymentsByEntry.get(e.payroll_entry_id) || []
    }));

    return {
      msg: 'ok',
      data: {
        payroll: payrollRows[0],
        entries: fullEntries,
        totals: {
          earnings: this.roundMoney(
            fullEntries.reduce((s, e) => s + Number(e.total_earnings || 0), 0)
          ),
          deductions: this.roundMoney(
            fullEntries.reduce((s, e) => s + Number(e.total_deductions || 0), 0)
          ),
          net: this.roundMoney(fullEntries.reduce((s, e) => s + Number(e.net_total || 0), 0))
        }
      }
    };
  }

  async addManualDetail(entryId, conceptId, quantity, amount) {
    try {
      const data = await this.db.withTransaction(async (q) => {
        const entries = await q(this.query.Payroll.findEntry, [entryId]);
        if (!entries.length) {
          const err = new Error('Registro de nómina no encontrado');
          err.code = 'not_found';
          throw err;
        }
        if (entries[0].payroll_status !== PAYROLL_STATUS.DRAFT) {
          const err = new Error('Solo se pueden editar detalles en borrador');
          err.code = 'invalid';
          throw err;
        }
        const concepts = await q(this.query.Payroll.findConcept, [conceptId]);
        if (!concepts.length) {
          const err = new Error('Concepto no encontrado');
          err.code = 'not_found';
          throw err;
        }
        const qty = Number(quantity);
        const amt = this.roundMoney(amount);
        if (!(qty > 0) || !(amt > 0)) {
          const err = new Error('Cantidad y monto deben ser mayores a 0');
          err.code = 'validation';
          throw err;
        }
        const detail = await q(this.query.Payroll.insertDetail, [
          entryId,
          conceptId,
          qty,
          amt,
          null
        ]);
        const entry = await this.recalcEntry(q, entryId);
        return { detail: detail[0], entry };
      });
      return { msg: 'Concepto agregado', data };
    } catch (ex) {
      return { msg: ex.message || 'Error al agregar concepto', err: ex.code || 'error' };
    }
  }

  async removeDetail(detailId) {
    try {
      const data = await this.db.withTransaction(async (q) => {
        const details = await q(this.query.Payroll.findDetail, [detailId]);
        if (!details.length) {
          const err = new Error('Detalle no encontrado');
          err.code = 'not_found';
          throw err;
        }
        const detail = details[0];
        if (detail.payroll_status !== PAYROLL_STATUS.DRAFT) {
          const err = new Error('Solo se pueden editar detalles en borrador');
          err.code = 'invalid';
          throw err;
        }
        await q(this.query.Payroll.deleteDetail, [detailId]);
        const entry = await this.recalcEntry(q, detail.payroll_entry_id);
        return { removed: detail, entry };
      });
      return { msg: 'Detalle eliminado', data };
    } catch (ex) {
      return { msg: ex.message || 'Error al eliminar detalle', err: ex.code || 'error' };
    }
  }

  async finalizePayroll(payrollId) {
    try {
      const data = await this.db.withTransaction(async (q) => {
        const payrollRows = await q(this.query.Payroll.findPayroll, [payrollId]);
        if (!payrollRows.length) {
          const err = new Error('Nómina no encontrada');
          err.code = 'not_found';
          throw err;
        }
        if (payrollRows[0].status !== PAYROLL_STATUS.DRAFT) {
          const err = new Error('La nómina ya está finalizada');
          err.code = 'invalid';
          throw err;
        }
        const entries = await q(this.query.Payroll.listEntriesByPayroll, [payrollId]);
        if (!entries.length) {
          const err = new Error('Debe generar la nómina antes de finalizar');
          err.code = 'empty';
          throw err;
        }

        const loanDetails = await q(this.query.Payroll.listLoanDetailsByPayroll, [payrollId]);
        for (const row of loanDetails) {
          await q(this.query.Payroll.applyLoanInstallment, [row.loan_id, row.amount]);
        }

        const finalized = await q(this.query.Payroll.finalizePayroll, [payrollId]);
        if (!finalized.length) {
          const err = new Error('No se pudo finalizar la nómina');
          err.code = 'error';
          throw err;
        }
        return finalized[0];
      });
      return { msg: 'Nómina finalizada', data };
    } catch (ex) {
      return { msg: ex.message || 'Error al finalizar nómina', err: ex.code || 'error' };
    }
  }

  async registerPayment(entryId, paymentDate, paymentMethod, notes) {
    try {
      const data = await this.db.withTransaction(async (q) => {
        const entries = await q(this.query.Payroll.findEntry, [entryId]);
        if (!entries.length) {
          const err = new Error('Registro de nómina no encontrado');
          err.code = 'not_found';
          throw err;
        }
        const entry = entries[0];
        if (entry.payroll_status !== PAYROLL_STATUS.FINALIZED) {
          const err = new Error('Solo se puede pagar una nómina finalizada');
          err.code = 'invalid';
          throw err;
        }
        const existing = await q(this.query.Payroll.listPaymentsByEntry, [entryId]);
        if (existing.length) {
          const err = new Error('Este registro ya tiene un pago');
          err.code = 'invalid';
          throw err;
        }
        const amount = this.roundMoney(entry.net_total);
        if (amount < 0) {
          const err = new Error('El neto no puede ser negativo para registrar pago');
          err.code = 'invalid';
          throw err;
        }
        const payment = await q(this.query.Payroll.insertPayment, [
          entryId,
          paymentDate,
          amount,
          paymentMethod || PAYMENT_METHOD.TRANSFER,
          notes || null
        ]);
        return payment[0];
      });
      return { msg: 'Pago registrado', data };
    } catch (ex) {
      return { msg: ex.message || 'Error al registrar pago', err: ex.code || 'error' };
    }
  }
};

module.exports = Payroll;
