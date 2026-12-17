import { useState } from 'react';
import logo from './assets/watoto-logo.png';
import Contracts from './pages/Contracts';
import Employees from './pages/Employees';
import Overview from './pages/Overview';
import Settings from './pages/Settings';

const MENU = [
  { page: 'overview', label: 'Overview' },
  { page: 'staff', label: 'Staff' },
  { page: 'volunteers', label: 'Volunteers' },
  { page: 'contracts', label: 'Contracts' },
  { page: 'settings', label: 'Settings' },
];

export default function App() {
  const [page, setPage] = useState('overview');

  let content;
  if (page === 'contracts') content = <Contracts />;
  else if (page === 'staff') content = <Employees key="staff" type="Staff" />;
  else if (page === 'volunteers') content = <Employees key="volunteers" type="Volunteer" />;
  else if (page === 'settings') content = <Settings />;
  else content = <Overview onNavigate={setPage} />;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src={logo} alt="Watoto" />
          <span>HR Management System</span>
        </div>
        <nav className="sidebar-nav">
          {MENU.map((item) => (
            <button
              key={item.page}
              className={page === item.page ? 'nav-item active' : 'nav-item'}
              aria-current={page === item.page ? 'page' : undefined}
              onClick={() => setPage(item.page)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main">{content}</main>
    </div>
  );
}
