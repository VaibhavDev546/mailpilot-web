import React, { useState } from 'react';
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '@/constants';
import { ApiError, login } from '@/services/http';

const sequence = [
  { step: '01', label: 'Enquiry', day: 'Day 0' },
  { step: '02', label: 'Follow-up', day: 'Day 3' },
  { step: '03', label: 'Final note', day: 'Day 7' },
];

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
      <section className="login-story" aria-label="About MailPilot">
        <div className="airmail-band" />
        <div className="story-inner">
          <div className="login-brand">
            <span className="brand-mark"><Mail size={18} strokeWidth={2.2} /></span>
            <span className="brand-text"><strong>MailPilot</strong><em>Outreach desk</em></span>
          </div>
          <div className="story-main">
            <div className="story-copy">
              <span className="eyebrow">Personal outreach, on schedule</span>
              <h1>Every follow-up,<br /><em>delivered</em> on time.</h1>
              <p>Track recruiters, send thoughtful campaigns and let timed sequences handle the follow-ups — all from one desk.</p>
            </div>
            <ol className="story-steps" aria-label="Example follow-up sequence">
              {sequence.map((item) => (
                <li key={item.step}>
                  <span className="step-num">{item.step}</span>
                  <span className="step-body"><strong>{item.label}</strong><em>{item.day}</em></span>
                </li>
              ))}
            </ol>
          </div>
          <div className="story-foot">Your workspace is private and protected.</div>
        </div>
      </section>
      <section className="login-panel">
        <div className="login-card">
          <div className="mobile-brand">
            <span className="brand-mark"><Mail size={18} strokeWidth={2.2} /></span>
            <span className="brand-text"><strong>MailPilot</strong><em>Outreach desk</em></span>
          </div>
          <div className="login-heading">
            <span className="eyebrow">Welcome back</span>
            <h2>Sign in to your workspace</h2>
            <p className="login-subtitle">Use the owner account for your MailPilot backend.</p>
          </div>
          <form onSubmit={submit}>
            <label className="web-label" htmlFor="email">Email address</label>
            <div className="web-input-wrap"><Mail size={16} /><input id="email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required autoFocus /></div>
            <label className="web-label" htmlFor="password">Password</label>
            <div className="web-input-wrap"><LockKeyhole size={16} /><input id="password" type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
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
