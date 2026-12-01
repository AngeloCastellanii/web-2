-- Ejecutar después de schema.sql y seed.sql (opcional).
-- La app sigue conectando como el usuario de config. Estos roles valen para conexiones directas.
-- Las vistas ya se crean en schema.sql; aquí solo se otorgan privilegios.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'payroll_admin') THEN
    CREATE ROLE payroll_admin;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'payroll_hr') THEN
    CREATE ROLE payroll_hr;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'payroll_employee') THEN
    CREATE ROLE payroll_employee;
  END IF;
END $$;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM payroll_admin, payroll_hr, payroll_employee;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM payroll_admin, payroll_hr, payroll_employee;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO payroll_admin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO payroll_admin;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  department,
  position,
  person,
  employee,
  concept,
  payroll,
  payroll_entry,
  payroll_detail,
  payment,
  loan,
  pay_frequency
TO payroll_hr;

GRANT SELECT ON
  profile,
  object,
  method,
  permission,
  user_profile
TO payroll_hr;

GRANT USAGE, SELECT ON SEQUENCE
  department_department_id_seq,
  position_position_id_seq,
  person_person_id_seq,
  employee_employee_id_seq,
  concept_concept_id_seq,
  payroll_payroll_id_seq,
  payroll_entry_payroll_entry_id_seq,
  payroll_detail_payroll_detail_id_seq,
  payment_payment_id_seq,
  loan_loan_id_seq,
  pay_frequency_pay_frequency_id_seq
TO payroll_hr;

GRANT SELECT ON
  v_employee_directory,
  v_payroll_summary,
  v_open_loan,
  v_profile_permission
TO payroll_employee;
