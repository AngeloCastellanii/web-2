-- Seed data for Payroll MVP

-- Profiles
INSERT INTO profile (name, description) VALUES
  ('Admin', 'Full system access'),
  ('HR', 'Human resources payroll management'),
  ('Employee', 'Read-only employee access');

-- Admin person + user (password: admin123 — plain for course-style auth)
INSERT INTO person (first_name, last_name, national_id, birth_date)
VALUES ('System', 'Admin', 'V00000000', '1990-01-01');

INSERT INTO "user" (person_id, email, password_hash, is_active)
VALUES (1, 'admin@payroll.local', 'admin123', TRUE);

INSERT INTO user_profile (user_id, profile_id) VALUES (1, 1);

-- HR demo
INSERT INTO person (first_name, last_name, national_id, birth_date)
VALUES ('Ana', 'Recursos', 'V11111111', '1992-05-10');

INSERT INTO "user" (person_id, email, password_hash, is_active)
VALUES (2, 'hr@payroll.local', 'hr123', TRUE);

INSERT INTO user_profile (user_id, profile_id) VALUES (2, 2);

-- Employee demo (persona + usuario de solo lectura)
INSERT INTO person (first_name, last_name, national_id, birth_date)
VALUES ('Luis', 'Empleado', 'V22222222', '1995-08-20');

INSERT INTO "user" (person_id, email, password_hash, is_active)
VALUES (3, 'empleado@payroll.local', 'emp123', TRUE);

INSERT INTO user_profile (user_id, profile_id) VALUES (3, 3);

-- Catalogs
INSERT INTO pay_frequency (name, description) VALUES
  ('WEEKLY', 'Weekly payments'),
  ('BIWEEKLY', 'Biweekly payments'),
  ('MONTHLY', 'Monthly payments');

INSERT INTO department (name, description) VALUES
  ('Human Resources', 'Recursos humanos'),
  ('Finance', 'Finanzas y contabilidad'),
  ('Operations', 'Operaciones'),
  ('IT', 'Tecnología e infraestructura'),
  ('Sales', 'Ventas y atención al cliente');

INSERT INTO position (name, description) VALUES
  ('Analyst', 'Analista'),
  ('Manager', 'Gerente de área'),
  ('Clerk', 'Asistente administrativo'),
  ('Developer', 'Desarrollador'),
  ('Accountant', 'Contador'),
  ('Supervisor', 'Supervisor de operaciones');

INSERT INTO concept (name, effect, category, is_automatic, calc_type, calc_value) VALUES
  ('Base Salary', 'CREDIT', 'BASE_SALARY', TRUE, 'FIXED_AMOUNT', NULL),
  ('Overtime', 'CREDIT', 'OVERTIME', FALSE, 'MANUAL', NULL),
  ('Bonus', 'CREDIT', 'BONUS', FALSE, 'FIXED_AMOUNT', NULL),
  ('Legal Deduction SSO', 'DEBIT', 'LEGAL_DEDUCTION', TRUE, 'PERCENT_SALARY', 0.0400),
  ('Optional Deduction', 'DEBIT', 'OPTIONAL', FALSE, 'FIXED_AMOUNT', NULL),
  ('Loan Installment', 'DEBIT', 'LOAN', TRUE, 'FIXED_AMOUNT', NULL);

-- Personas adicionales (demo)
INSERT INTO person (first_name, last_name, national_id, birth_date) VALUES
  ('Carla', 'Operaciones', 'V33333333', '1993-03-12'),
  ('Miguel', 'Finanzas', 'V44444444', '1988-11-02'),
  ('Sofía', 'Sistemas', 'V55555555', '1996-07-18'),
  ('Pedro', 'Ventas', 'V66666666', '1991-04-25'),
  ('María', 'Contable', 'V77777777', '1989-09-09'),
  ('José', 'Supervisor', 'V88888888', '1987-12-30');

-- Empleados demo
-- pay_frequency: 1 WEEKLY, 2 BIWEEKLY, 3 MONTHLY
-- department: 1 HR, 2 Finance, 3 Operations, 4 IT, 5 Sales
-- position: 1 Analyst, 2 Manager, 3 Clerk, 4 Developer, 5 Accountant, 6 Supervisor
INSERT INTO employee (person_id, hire_date, pay_modality, base_salary, pay_frequency_id, department_id, position_id)
VALUES
  (3, '2024-01-15', 'FIXED', 1200.00, 3, 1, 3),  -- Luis Empleado (HR / Clerk) MONTHLY
  (4, '2023-06-01', 'FIXED', 1800.00, 3, 3, 1),  -- Carla (Operations / Analyst) MONTHLY
  (5, '2022-03-10', 'FIXED', 2500.00, 3, 2, 2),  -- Miguel (Finance / Manager) MONTHLY
  (6, '2024-08-01', 'FIXED', 2200.00, 3, 4, 4),  -- Sofía (IT / Developer) MONTHLY
  (7, '2023-11-20', 'FIXED', 1500.00, 2, 5, 1),  -- Pedro (Sales / Analyst) BIWEEKLY
  (8, '2021-05-05', 'FIXED', 2100.00, 3, 2, 5),  -- María (Finance / Accountant) MONTHLY
  (9, '2020-02-14', 'FIXED', 1900.00, 3, 3, 6);  -- José (Operations / Supervisor) MONTHLY

-- Préstamos demo
INSERT INTO loan (employee_id, total_amount, remaining_balance, installment, start_date, status)
VALUES
  (1, 600.00, 600.00, 100.00, '2025-01-01', 'ACTIVE'),   -- Luis
  (3, 1200.00, 800.00, 200.00, '2025-06-01', 'ACTIVE'),  -- Miguel
  (4, 500.00, 500.00, 50.00, '2025-09-01', 'ACTIVE'),    -- Sofía
  (7, 300.00, 0.00, 50.00, '2024-01-01', 'PAID');        -- José (cerrado)

-- Nómina borrador lista para generar (mensual)
INSERT INTO payroll (start_date, end_date, pay_date, status, pay_frequency_id, notes)
VALUES
  ('2025-12-01', '2025-12-31', '2025-12-31', 'DRAFT', 3, 'Nómina mensual demo — generar recibos'),
  ('2025-11-01', '2025-11-30', '2025-11-30', 'DRAFT', 3, 'Nómina noviembre (borrador vacío)');

-- Security objects
INSERT INTO object (object_de) VALUES
  ('Department'),
  ('Position'),
  ('PayFrequency'),
  ('Person'),
  ('Employee'),
  ('Concept'),
  ('Payroll'),
  ('Loan'),
  ('Profile'),
  ('Permission');

-- Helper: insert methods for an object by name
-- Department
INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listDepartments'), ('findDepartment'), ('insertDepartment'), ('updateDepartment'), ('deleteDepartment')
) AS t(m) WHERE object_de = 'Department';

INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listPositions'), ('findPosition'), ('insertPosition'), ('updatePosition'), ('deletePosition')
) AS t(m) WHERE object_de = 'Position';

INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listPayFrequencies'), ('findPayFrequency')
) AS t(m) WHERE object_de = 'PayFrequency';

INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listPersons'), ('findPerson'), ('insertPerson'), ('updatePerson'), ('deletePerson')
) AS t(m) WHERE object_de = 'Person';

INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listEmployees'), ('findEmployee'), ('insertEmployee'), ('updateEmployee'), ('deleteEmployee')
) AS t(m) WHERE object_de = 'Employee';

INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listConcepts'), ('findConcept'), ('insertConcept'), ('updateConcept'), ('deleteConcept')
) AS t(m) WHERE object_de = 'Concept';

INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listPayrolls'),
  ('findPayroll'),
  ('insertPayroll'),
  ('updatePayroll'),
  ('deletePayroll'),
  ('generatePayroll'),
  ('getPayrollFull'),
  ('addManualDetail'),
  ('removeDetail'),
  ('finalizePayroll'),
  ('registerPayment')
) AS t(m) WHERE object_de = 'Payroll';

INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listLoans'), ('findLoan'), ('insertLoan'), ('updateLoan'), ('deleteLoan')
) AS t(m) WHERE object_de = 'Loan';

INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listProfiles'), ('findProfile')
) AS t(m) WHERE object_de = 'Profile';

INSERT INTO method (object_id, method_de)
SELECT object_id, m FROM object, (VALUES
  ('listMethods'), ('listPermissionsByProfile'), ('grantPermission'), ('revokePermission')
) AS t(m) WHERE object_de = 'Permission';

-- Admin: todos los métodos, incluidos Profile y Permission
INSERT INTO permission (profile_id, method_id)
SELECT 1, method_id FROM method WHERE method_atx = TRUE;

-- HR: negocio, sin administrar perfiles ni permisos
INSERT INTO permission (profile_id, method_id)
SELECT 2, m.method_id
FROM method m
INNER JOIN object o ON o.object_id = m.object_id
WHERE m.method_atx = TRUE
  AND o.object_de NOT IN ('Profile', 'Permission');

-- Employee: solo listar, buscar y ver detalle de nómina
INSERT INTO permission (profile_id, method_id)
SELECT 3, m.method_id
FROM method m
INNER JOIN object o ON o.object_id = m.object_id
WHERE m.method_atx = TRUE
  AND o.object_de IN ('Department', 'Position', 'PayFrequency', 'Employee', 'Concept', 'Payroll', 'Loan')
  AND (
    m.method_de LIKE 'list%'
    OR m.method_de LIKE 'find%'
    OR m.method_de = 'getPayrollFull'
  );
