import { useEffect, useState } from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import Lista from './pages/Lista';
import Mapa from './pages/Mapa';
import Stats from './pages/Stats';
import Documento from './pages/Documento';
import Conceitos from './pages/Conceitos';
import LoginScreen, { hasPassedLanding } from './components/LoginScreen';
import { isAdminSession, setAdminSession, checkAdminLogin } from './api';

export default function App() {
  const [pastLanding, setPastLanding] = useState(false);
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    setPastLanding(hasPassedLanding());
    setAdmin(isAdminSession());
  }, []);

  if (!pastLanding) {
    return (
      <LoginScreen
        onSuccess={() => {
          setPastLanding(true);
          setAdmin(isAdminSession());
        }}
      />
    );
  }

  const handleAdminToggle = () => {
    if (admin) {
      setAdminSession(false);
      setAdmin(false);
      return;
    }
    const user = window.prompt('Admin username (or cancel to stay as guest)');
    if (user == null) return;
    const pass = window.prompt('Admin password');
    if (pass == null) return;
    if (checkAdminLogin(user, pass)) {
      setAdminSession(true);
      setAdmin(true);
    } else {
      window.alert('Invalid credentials. You can keep browsing as guest — full access to list, map, stats and documents.');
    }
  };

  return (
    <>
      <nav className="navbar navbar-expand-lg navbar-dark navbar-lex">
        <div className="container-fluid">
          <NavLink className="navbar-brand" to="/">
            <i className="bi bi-journal-richtext me-2" aria-hidden />
            BRAZ
          </NavLink>
          <span className="navbar-text me-auto ms-2 d-none d-md-inline">
            Brazilian legislation & case law · URN mapping & citation tracing · Research & teaching
          </span>
          <div className="d-flex align-items-center gap-2">
            <span className="navbar-text small text-secondary d-none d-sm-inline" title="Guests see all data; admins can refresh refs/trace">
              {admin ? (
                <span className="text-lex-cyan"><i className="bi bi-shield-check me-1" /> Admin</span>
              ) : (
                <span><i className="bi bi-person me-1" /> Guest</span>
              )}
            </span>
            <div className="btn-group">
              <NavLink to="/" end className={({ isActive }) => `btn btn-outline-secondary ${isActive ? 'active' : ''}`}>
                <i className="bi bi-list-ul me-1" /> List
              </NavLink>
              <NavLink to="/mapa" className={({ isActive }) => `btn btn-outline-secondary ${isActive ? 'active' : ''}`}>
                <i className="bi bi-diagram-3 me-1" /> URN Map
              </NavLink>
              <NavLink to="/stats" className={({ isActive }) => `btn btn-outline-secondary ${isActive ? 'active' : ''}`}>
                <i className="bi bi-bar-chart me-1" /> Stats
              </NavLink>
              <NavLink to="/conceitos" className={({ isActive }) => `btn btn-outline-secondary ${isActive ? 'active' : ''}`}>
                <i className="bi bi-book me-1" /> Guide
              </NavLink>
              <button type="button" className={`btn btn-outline-secondary ${admin ? 'active' : ''}`} onClick={handleAdminToggle} title={admin ? 'Sign out (stay as guest)' : 'Sign in to refresh refs/trace'}>
                <i className={`bi ${admin ? 'bi-box-arrow-right' : 'bi-box-arrow-in-right'} me-1`} />
                {admin ? 'Sign out' : 'Admin login'}
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="container-fluid py-4">
        <Routes>
          <Route path="/" element={<Lista />} />
          <Route path="/mapa" element={<Mapa />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/conceitos" element={<Conceitos />} />
          <Route path="/doc/:id" element={<Documento />} />
        </Routes>
      </main>
    </>
  );
}
