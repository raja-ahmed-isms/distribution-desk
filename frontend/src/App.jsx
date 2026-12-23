import { useEffect, useState } from 'react';
import { api, getCsrf } from './lib/api.js';
import Login from './components/Login.jsx';
import MfaChallenge from './components/MfaChallenge.jsx';
import Shell from './components/Shell.jsx';
import Workspace from './pages/Workspace.jsx';
import InitialPasswordChange from './components/InitialPasswordChange.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [state, setState] = useState('checking');
  const [error, setError] = useState('');
  const [page, setPage] = useState('Dashboard');
  const [mfa, setMfa] = useState(null);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  useEffect(() => {
    const navigate = event => setPage(event.detail);
    window.addEventListener('dd-navigate', navigate);
    return () => window.removeEventListener('dd-navigate', navigate);
  }, []);
  useEffect(() => {
    let cancelled = false;
    const query = new URLSearchParams(window.location.search);
    if (query.has('auth')) { window.history.replaceState({}, document.title, window.location.pathname); }
    api('/auth/me').then(result => {
      if (!cancelled) { setUser(result.user); setMustChangePassword(Boolean(result.mustChangePassword || result.user.mustChangePassword)); setPage(result.user.role === 'STAFF' ? 'Products' : 'Dashboard'); setState('ready'); setMfa(null); }
    }).catch(async () => {
      try {
        const status = await api('/auth/mfa/status');
        if (!cancelled && status.pending) { setMfa({ setupRequired: status.setupRequired }); setState('mfa'); return; }
      } catch {}
      if (!cancelled) { setState('login'); if (query.get('auth') === 'google-not-authorized') setError('This Google account is not authorized. Ask an administrator to create your user account first.'); else if (query.get('auth') === 'google-account-mismatch') setError('This account is linked to a different Google identity. Contact your administrator.'); else if (query.get('auth') === 'google-error') setError('Google sign-in was cancelled or failed. Please try again.'); }
    });
    return () => { cancelled = true; };
  }, []);
  function handleMfaRequired(nextMfa) { setError(''); setMustChangePassword(Boolean(nextMfa.mustChangePassword)); setMfa(nextMfa); setState('mfa'); }
  async function handleMfaComplete(nextUser) { setError(''); setMfa(null); setUser(nextUser); setMustChangePassword(Boolean(nextUser.mustChangePassword || mustChangePassword)); setPage(nextUser.role === 'STAFF' ? 'Products' : 'Dashboard'); setState('ready'); }
  async function handlePasswordChanged(nextUser) { setUser(nextUser); setMustChangePassword(false); }
  async function handleCancelMfa() { try { await getCsrf(); await api('/auth/logout', { method: 'POST' }); } catch {} setMfa(null); setUser(null); setState('login'); }
  async function handleLogout() {
    try { await getCsrf(); await api('/auth/logout', { method: 'POST' }); }
    catch (err) { setError(err.message); }
    finally { setUser(null); setState('login'); }
  }
  if (state === 'checking') return <main className="auth-loading" aria-live="polite">Checking secure session…</main>;
  if (state === 'mfa' && mfa) return <MfaChallenge setupRequired={mfa.setupRequired} onComplete={handleMfaComplete} onCancel={handleCancelMfa}/>;
  if (user && state === 'ready' && mustChangePassword) return <InitialPasswordChange onComplete={handlePasswordChanged} onLogout={handleLogout}/>;
  if (!user || state === 'login') return <><Login onMfaRequired={handleMfaRequired}/>{error && <div className="auth-global-error" role="alert">{error}</div>}</>;
  return <Shell user={user} page={page} setPage={setPage} onLogout={handleLogout}><Workspace page={page} user={user} /></Shell>;
}
