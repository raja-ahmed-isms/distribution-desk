import { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api.js';
import PasswordField from './PasswordField.jsx';

export default function InitialPasswordChange({ onComplete, onLogout }) {
  const [currentPassword,setCurrentPassword]=useState('');
  const [newPassword,setNewPassword]=useState('');
  const [confirmPassword,setConfirmPassword]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setError('');if(newPassword!==confirmPassword){setError('The new passwords do not match.');return;}if(newPassword.length<14){setError('Use at least 14 characters for your new password.');return;}setBusy(true);try{const result=await api('/auth/password/change',{method:'POST',body:{currentPassword,newPassword}});onComplete(result.user);}catch(err){setError(err.message||'Could not change password.');}finally{setBusy(false);}}
  return <main className="login-shell"><section className="login-card"><div className="brand-mark"><KeyRound size={28}/></div><h1>Change your temporary password</h1><p className="muted">Before opening Distribution Desk, replace the initial password with your own private password.</p><form onSubmit={submit}><PasswordField label="Temporary password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} name="currentPassword"/><PasswordField label="New password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} name="newPassword" autoComplete="new-password"/><PasswordField label="Confirm new password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} name="confirmPassword" autoComplete="new-password"/>{error&&<div className="error-message" role="alert">{error}</div>}<button className="primary full" disabled={busy}>{busy?'Saving…':'Save new password'}</button></form><button type="button" className="quiet-button mfa-cancel" onClick={onLogout}>Sign out</button><div className="secure-note"><ShieldCheck size={15}/> The temporary password will stop working after this change.</div></section></main>;
}
