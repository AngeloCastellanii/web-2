// Constantes de dominio compartidas (evitar strings repartidos)
module.exports = {
  PAYROLL_STATUS: {
    DRAFT: 'DRAFT',
    FINALIZED: 'FINALIZED'
  },
  CONCEPT_EFFECT: {
    CREDIT: 'CREDIT',
    DEBIT: 'DEBIT'
  },
  CONCEPT_CATEGORY: {
    BASE_SALARY: 'BASE_SALARY',
    LOAN: 'LOAN'
  },
  CALC_TYPE: {
    FIXED_AMOUNT: 'FIXED_AMOUNT',
    PERCENT_SALARY: 'PERCENT_SALARY',
    MANUAL: 'MANUAL'
  },
  LOAN_STATUS: {
    ACTIVE: 'ACTIVE',
    PAID: 'PAID'
  },
  PAYMENT_METHOD: {
    TRANSFER: 'TRANSFER',
    CASH: 'CASH',
    CHECK: 'CHECK'
  }
};
