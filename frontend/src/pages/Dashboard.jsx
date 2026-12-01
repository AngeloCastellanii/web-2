import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { proccess } from '../api';
import { useAuth } from '../AuthContext';

export default function Dashboard() {
  const { user, canWrite } = useAuth();
  const [stats, setStats] = useState({
    employees: 0,
    payrolls: 0,
    drafts: 0,
    loans: 0
  });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    Promise.all([
      proccess('Employee', 'listEmployees', []),
      proccess('Payroll', 'listPayrolls', []),
      proccess('Loan', 'listLoans', [])
    ]).then(([e, p, l]) => {
      if (e.err || p.err || l.err) {
        setMsg(e.msg || p.msg || l.msg || 'No se pudieron cargar los indicadores');
        return;
      }
      const payrolls = p.data || [];
      setStats({
        employees: (e.data || []).length,
        payrolls: payrolls.length,
        drafts: payrolls.filter((x) => x.status === 'DRAFT').length,
        loans: (l.data || []).filter((x) => x.status === 'ACTIVE').length
      });
    });
  }, []);

  return (
    <div>
      <div className="page-header">
        <h2>Inicio</h2>
      </div>
      <div className="panel">
        <p style={{ margin: '0 0 1rem', color: 'var(--muted)' }}>
          Hola {user?.first_name || 'usuario'}.{' '}
          {canWrite
            ? 'Puedes crear borradores, generar recibos, finalizar y registrar pagos.'
            : 'Tu perfil es de solo lectura.'}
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
          <Link to="/payrolls">
            <button type="button">Ir a nóminas</button>
          </Link>
          <Link to="/employees">
            <button type="button" className="secondary">
              Empleados
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
