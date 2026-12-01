import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Layout() {
  const { user, logout, can } = useAuth();

  const links = [
    { to: '/', label: 'Inicio', end: true, show: true },
    {
      to: '/departments',
      label: 'Departamentos',
      show: can('Department', 'listDepartments')
    },
    {
      to: '/positions',
      label: 'Cargos',
      show: can('Position', 'listPositions')
    },
    {
      to: '/employees',
      label: 'Empleados',
      show: can('Employee', 'listEmployees')
    },
    {
      to: '/concepts',
      label: 'Conceptos',
      show: can('Concept', 'listConcepts')
    },
    {
      to: '/payrolls',
      label: 'Nóminas',
      show: can('Payroll', 'listPayrolls')
    },
    {
      to: '/loans',
      label: 'Préstamos',
      show: can('Loan', 'listLoans')
    },
    {
      to: '/profiles',
      label: 'Perfiles',
      show: can('Profile', 'listProfiles')
    },
    {
      to: '/permissions',
      label: 'Permisos',
      show: can('Permission', 'listMethods')
    }
  ].filter((l) => l.show);

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">Nómina</div>
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            {l.label}
          </NavLink>
        ))}
        <div className="sidebar-footer">
          <div className="user-chip">
            {user?.first_name || user?.user_na || user?.email}
            {user?.profile_name ? ` · ${user.profile_name}` : ''}
          </div>
          <button type="button" className="secondary" onClick={logout}>
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
