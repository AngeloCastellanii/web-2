-- Parche para bases ya creadas con schema/seed anteriores.
-- Si puedes recrear la BD, preferí schema.sql + seed.sql.

ALTER TABLE payroll_detail
  ADD COLUMN IF NOT EXISTS loan_id INT REFERENCES loan(loan_id);

CREATE OR REPLACE VIEW v_employee_directory AS
SELECT
  e.employee_id,
  p.first_name,
  p.last_name,
  p.national_id,
  d.name AS department_name,
  pos.name AS position_name,
  pf.name AS pay_frequency_name,
  e.hire_date,
  e.pay_modality,
  e.base_salary
FROM employee e
INNER JOIN person p ON p.person_id = e.person_id
INNER JOIN department d ON d.department_id = e.department_id
INNER JOIN position pos ON pos.position_id = e.position_id
INNER JOIN pay_frequency pf ON pf.pay_frequency_id = e.pay_frequency_id
WHERE e.is_active = TRUE;

CREATE OR REPLACE VIEW v_payroll_summary AS
SELECT
  pr.payroll_id,
  pr.start_date,
  pr.end_date,
  pr.pay_date,
  pr.status,
  pr.notes,
  pf.name AS pay_frequency_name
FROM payroll pr
INNER JOIN pay_frequency pf ON pf.pay_frequency_id = pr.pay_frequency_id;

CREATE OR REPLACE VIEW v_open_loan AS
SELECT
  l.loan_id,
  l.employee_id,
  p.first_name,
  p.last_name,
  l.total_amount,
  l.remaining_balance,
  l.installment,
  l.start_date,
  l.status
FROM loan l
INNER JOIN employee e ON e.employee_id = l.employee_id
INNER JOIN person p ON p.person_id = e.person_id
WHERE l.status <> 'PAID';

CREATE OR REPLACE VIEW v_profile_permission AS
SELECT
  pr.profile_id,
  pr.name AS profile_name,
  o.object_de,
  m.method_id,
  m.method_de,
  pe.permission_id
FROM profile pr
LEFT JOIN permission pe ON pe.profile_id = pr.profile_id
LEFT JOIN method m ON m.method_id = pe.method_id
LEFT JOIN object o ON o.object_id = m.object_id;

INSERT INTO method (object_id, method_de)
SELECT o.object_id, t.m
FROM object o
CROSS JOIN (VALUES
  ('generatePayroll'),
  ('getPayrollFull'),
  ('addManualDetail'),
  ('removeDetail'),
  ('finalizePayroll'),
  ('registerPayment')
) AS t(m)
WHERE o.object_de = 'Payroll'
ON CONFLICT (object_id, method_de) DO NOTHING;

INSERT INTO permission (profile_id, method_id)
SELECT 1, m.method_id
FROM method m
INNER JOIN object o ON o.object_id = m.object_id
WHERE o.object_de = 'Payroll'
  AND m.method_de IN (
    'generatePayroll', 'getPayrollFull', 'addManualDetail',
    'removeDetail', 'finalizePayroll', 'registerPayment'
  )
ON CONFLICT (profile_id, method_id) DO NOTHING;

INSERT INTO permission (profile_id, method_id)
SELECT 2, m.method_id
FROM method m
INNER JOIN object o ON o.object_id = m.object_id
WHERE o.object_de = 'Payroll'
  AND m.method_de IN (
    'generatePayroll', 'getPayrollFull', 'addManualDetail',
    'removeDetail', 'finalizePayroll', 'registerPayment'
  )
ON CONFLICT (profile_id, method_id) DO NOTHING;

INSERT INTO permission (profile_id, method_id)
SELECT 3, m.method_id
FROM method m
INNER JOIN object o ON o.object_id = m.object_id
WHERE o.object_de = 'Payroll'
  AND m.method_de = 'getPayrollFull'
ON CONFLICT (profile_id, method_id) DO NOTHING;
