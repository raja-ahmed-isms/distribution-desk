import { useEffect, useState } from 'react';
import { ShieldCheck, Smartphone, Copy, KeyRound } from 'lucide-react';
import { api, getCsrf } from '../lib/api.js';

export default function MfaChallenge({ setupRequired, onComplete, onCancel }) {
  const [setup,setSetup]=useState(null);
  const [token,setToken]=useState('');
  const [recoveryCode,setRecoveryCode]=useState('');
  const [useRecovery,setUseRecovery]=useState(false);
  const [recoveryCodes,setRecoveryCodes]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [verifiedUser,setVerifiedUser]=useState(null);
  useEffect(()=>{let alive=true;if(setupRequired){api('/auth/mfa/setup',{method:'POST'}).then(data=>{if(alive)setSetup(data)}).catch(e=>{if(alive)setError(e.message)});}return()=>{alive=false};},[setupRequired]);
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');
    try{
      await getCsrf();
      const body=useRecovery?{recoveryCode}:{token};
      const result=await api('/auth/mfa/verify',{method:'POST',body});
      if(result.recoveryCodes?.length){setRecoveryCodes(result.recoveryCodes);setVerifiedUser(result.user);}
      else onComplete(result.user);
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  async function copyCodes(){try{await navigator.clipboard.writeText(recoveryCodes.join('\n'));}catch{setError('Clipboard access was unavailable. Select and copy the codes manually.')}}
  if(recoveryCodes){
    return <main className="login-shell"><section className="login-card recovery-card"><div className="brand-mark"><KeyRound size={28}/></div><h1>Save your recovery codes</h1><p className="muted">These codes are shown only once. Each code can be used once if you cannot access your authenticator app. Store them somewhere private and separate from this computer.</p><div className="recovery-code-list">{recoveryCodes.map(code=><code key={code}>{code}</code>)}</div><button className="quiet-button full" type="button" onClick={copyCodes}><Copy size={15}/> Copy all recovery codes</button>{error&&<div className="error-message" role="alert">{error}</div>}<button className="primary full" type="button" onClick={()=>onComplete(verifiedUser)}>I saved these codes, continue</button><div className="secure-note"><ShieldCheck size={15}/> Anyone with these codes can access your account</div></section></main>;
  }
  return <main className="login-shell"><section className="login-card"><div className="brand-mark"><ShieldCheck size={28}/></div><h1>{setupRequired?'Set up two-factor authentication':'Verify your identity'}</h1><p className="muted">{setupRequired?'Every user must connect an authenticator app before entering the workspace.':'Enter an authenticator code or use one of your saved recovery codes.'}</p>
    {setupRequired&&<div className="mfa-setup">{setup?.qrDataUrl?<img className="mfa-qr" src={setup.qrDataUrl} alt="Authenticator setup QR code"/>:<p className="muted">Preparing secure setup…</p>}<p className="muted small-text">Scan with Google Authenticator, Microsoft Authenticator, 1Password, or another TOTP app.</p>{setup?.manualEntry&&<details><summary>Can't scan the QR code?</summary><p className="secret-code">{setup.manualEntry}</p><button className="quiet-button" type="button" onClick={()=>navigator.clipboard?.writeText(setup.manualEntry)}>Copy setup key</button></details>}</div>}
    {!setupRequired&&<button className="quiet-button recovery-toggle" type="button" onClick={()=>{setUseRecovery(v=>!v);setToken('');setRecoveryCode('');setError('')}}>{useRecovery?'Use authenticator code instead':'Use a recovery code'}</button>}
    <form onSubmit={submit}><label className="field"><span>{useRecovery?'Recovery code':'6-digit authenticator code'}</span><input value={useRecovery?recoveryCode:token} onChange={e=>useRecovery?setRecoveryCode(e.target.value.toUpperCase().slice(0,24)):setToken(e.target.value.replace(/\D/g,'').slice(0,6))} inputMode={useRecovery?'text':'numeric'} autoComplete="one-time-code" pattern={useRecovery?'[A-F0-9-]{16,24}':'[0-9]{6}'} minLength={useRecovery?16:6} maxLength={useRecovery?24:6} required autoFocus/></label>{error&&<div className="error-message" role="alert">{error}</div>}<button className="primary full" disabled={busy||(useRecovery?![16,20].includes(recoveryCode.replace(/-/g,'').length):token.length!==6)}>{busy?'Verifying…':setupRequired?'Enable 2FA and continue':'Verify and continue'}</button></form><button className="quiet-button mfa-cancel" type="button" onClick={onCancel}>Cancel and sign out</button><div className="secure-note"><Smartphone size={15}/> Authenticator codes change every 30 seconds</div></section></main>;
}
