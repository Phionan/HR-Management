import { useEffect, useState } from 'react';
import logo from './assets/watoto-logo.png';
import { auth } from './api';
import Contracts from './pages/Contracts';
import Employees from './pages/Employees';
import Login from './pages/Login';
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
  const [signedIn, setSignedIn] = useState(() => Boolean(auth.getToken()));
  const [notice, setNotice] = useState('');

  useEffect(() => {
    auth.onUnauthorized(() => {
      setNotice('Your session has ended. Please sign in again.');
      setSignedIn(false);
    });
  }, []);

  function handleLogin() {
    setNotice('');
    setPage('overview');
    setSignedIn(true);
  }

  function handleLogout() {
    auth.clear();
    setNotice('');
    setSignedIn(false);
  }

  if (!signedIn) {
    return <Login onLogin={handleLogin} notice={notice} />;
  }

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
        <div className="sidebar-footer">
          <button className="nav-item" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">{content}</main>
    </div>
  );
}
