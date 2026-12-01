import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { proccess } from '../api';
import { useAuth } from '../AuthContext';
import { LOAN_STATUS, PAYROLL_STATUS } from '../constants';

export default function Dashboard() {
  const { user, can, canWrite } = useAuth();
  const [stats, setStats] = useState({
    employees: 0,
    payrolls: 0,
    drafts: 0,
    loans: 0
  });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const tasks = [];
    if (can('Employee', 'listEmployees')) tasks.push(['employees', proccess('Employee', 'listEmployees', [])]);
    if (can('Payroll', 'listPayrolls')) tasks.push(['payrolls', proccess('Payroll', 'listPayrolls', [])]);
    if (can('Loan', 'listLoans')) tasks.push(['loans', proccess('Loan', 'listLoans', [])]);

    if (!tasks.length) return;

    Promise.all(tasks.map((t) => t[1])).then((results) => {
      const next = { employees: 0, payrolls: 0, drafts: 0, loans: 0 };
      results.forEach((r, i) => {
        const key = tasks[i][0];
        if (r.err) {
          setMsg(r.msg || 'No se pudieron cargar los indicadores');
          return;
        }
        const rows = r.data || [];
        if (key === 'employees') next.employees = rows.length;
        if (key === 'payrolls') {
          next.payrolls = rows.length;
          next.drafts = rows.filter((x) => x.status === PAYROLL_STATUS.DRAFT).length;
        }
        if (key === 'loans') {
          next.loans = rows.filter((x) => x.status === LOAN_STATUS.ACTIVE).length;
        }
      });
      setStats(next);
    });
  }, [can]);

  return (
    <div>
      <div className="page-header">
        <h2>Inicio</h2>
      </div>
      <div className="panel">
        <p style={{ margin: '0 0 1rem', color: 'var(--muted)' }}>
          Hola {user?.first_name || 'usuario'}
          {user?.profile_name ? ` (${user.profile_name})` : ''}.{' '}
          {canWrite
            ? 'Tus permisos permiten crear y editar datos de negocio.'
            : 'Tu perfil es de solo lectura según los permisos asignados.'}
        </p>
        <div className="stat-row">
          <div className="stat">
            <span>Empleados</span>
            <strong>{stats.employees}</strong>
          </div>
          <div className="stat">
            <span>Nóminas</span>
            <strong>{stats.payrolls}</strong>
          </div>
          <div className="stat">
            <span>Borradores</span>
            <strong>{stats.drafts}</strong>
          </div>
          <div className="stat">
            <span>Préstamos activos</span>
            <strong>{stats.loans}</strong>
          </div>
        </div>
        {msg && <div className="msg">{msg}</div>}
        <div className="actions" style={{ marginTop: '1rem' }}>
          {can('Payroll', 'listPayrolls') && (
            <Link to="/payrolls">
              <button type="button">Ir a nóminas</button>
            </Link>
          )}
          {can('Employee', 'listEmployees') && (
            <Link to="/employees">
              <button type="button" className="secondary">
                Empleados
              </button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
