import React, { useState } from 'react';
import { ArrowRight, AtSign, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '@/constants';
import { ApiError, login } from '@/services/http';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not sign in. Check the backend connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-layout">
      <section className="login-story">
        <div className="login-brand"><span className="brand-mark"><Mail size={20} /></span>MailPilot</div>
        <div className="story-copy">
          <span className="eyebrow"><span /> OUTREACH, IN MOTION</span>
          <h1>Make every<br /><em>follow-up</em> count.</h1>
          <p>Keep your job search moving with thoughtful outreach, clear next steps, and all your conversations in one place.</p>
        </div>
        <div className="story-foot"><ShieldCheck size={16} /> Your workspace is private and protected.</div>
        <div className="story-orb story-orb-one" /><div className="story-orb story-orb-two" />
      </section>
      <section className="login-panel">
        <div className="login-card">
          <div className="mobile-brand"><span className="brand-mark"><Mail size={19} /></span>MailPilot</div>
          <div className="login-heading">
            <span className="login-icon"><AtSign size={21} /></span>
            <p className="eyebrow">WELCOME BACK</p>
            <h2>Sign in to your workspace</h2>
            <p className="login-subtitle">Enter the owner account details for your MailPilot backend.</p>
          </div>
          <form onSubmit={submit}>
            <label className="web-label" htmlFor="email">Email address</label>
            <div className="web-input-wrap"><Mail size={17} /><input id="email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required autoFocus /></div>
            <label className="web-label" htmlFor="password">Password</label>
            <div className="web-input-wrap"><LockKeyhole size={17} /><input id="password" type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
            {error && <div className="login-error" role="alert">{error}</div>}
            <button className="login-submit" type="submit" disabled={busy}>{busy ? 'Signing in…' : <>Sign in <ArrowRight size={17} /></>}</button>
          </form>
          <div className="login-connection"><span className="connection-dot" /> Backend <code>{API_URL || 'not configured'}</code></div>
          <p className="login-note">Sign-in is handled by your MailPilot backend. Your password is never stored in this browser.</p>
        </div>
        <div className="panel-footer">MAILPILOT <span>•</span> PERSONAL OUTREACH, MADE CLEAR</div>
      </section>
    </div>
  );
}
