import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const links = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/departments', label: 'Departamentos' },
  { to: '/positions', label: 'Cargos' },
  { to: '/employees', label: 'Empleados' },
  { to: '/concepts', label: 'Conceptos' },
  { to: '/payrolls', label: 'Nóminas' },
  { to: '/loans', label: 'Préstamos' }
];

const adminLinks = [
  { to: '/profiles', label: 'Perfiles' },
  { to: '/permissions', label: 'Permisos' }
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();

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
        {isAdmin &&
          adminLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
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
