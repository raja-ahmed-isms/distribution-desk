import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
export default function PasswordField({ label, value, onChange, name, autoComplete = 'current-password', required = true }) {
  const [visible, setVisible] = useState(false);
  return <label className="field"><span>{label}</span><div className="password-wrap">
    <input name={name} type={visible ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} required={required}/>
    <button className="eye-button" type="button" aria-label={visible ? `Hide ${label}` : `Show ${label}`} aria-pressed={visible} onClick={() => setVisible(v => !v)}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
  </div></label>;
}
