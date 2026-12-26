import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '@/constants';
import { ApiError, getRegistrationStatus, login, register } from '@/services/http';

const sequence = [
  { step: '01', label: 'Enquiry', day: 'Day 0' },
  { step: '02', label: 'Follow-up', day: 'Day 3' },
  { step: '03', label: 'Final note', day: 'Day 7' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'checking' | 'signIn' | 'register' | 'statusError'>('checking');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [busy, setBusy] = useState(false);

  const checkRegistrationStatus = useCallback(async () => {
    setMode('checking');
    setStatusError('');
    try {
      const { registrationAvailable } = await getRegistrationStatus();
      setMode(registrationAvailable ? 'register' : 'signIn');
    } catch (cause) {
      setStatusError(cause instanceof ApiError ? cause.message : 'Could not check whether an owner account exists.');
      setMode('statusError');
    }
  }, []);

  useEffect(() => {
    void checkRegistrationStatus();
  }, [checkRegistrationStatus]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (mode === 'register') {
      if (password.length < 12) {
        setError('Choose a password with at least 12 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('The passwords do not match.');
        return;
      }
    }
    setBusy(true);
    try {
      if (mode === 'register') await register(email.trim(), password);
      else await login(email.trim(), password);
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
            <span className="eyebrow">{mode === 'register' ? 'First-time setup' : 'Welcome back'}</span>
            <h2>{mode === 'register' ? 'Create your owner account' : 'Sign in to your workspace'}</h2>
            <p className="login-subtitle">
              {mode === 'register'
                ? 'No owner account exists yet. Create one to get started.'
                : 'Use the owner account for your MailPilot backend.'}
            </p>
          </div>
          {mode === 'checking' && <p className="login-subtitle" role="status">Checking for an existing owner account…</p>}
          {mode === 'statusError' && (
            <div>
              <div className="login-error" role="alert">{statusError}</div>
              <button className="login-submit" type="button" onClick={() => void checkRegistrationStatus()}>Try again</button>
            </div>
          )}
          {(mode === 'register' || mode === 'signIn') && (
            <form onSubmit={submit}>
              <label className="web-label" htmlFor="email">Email address</label>
              <div className="web-input-wrap"><Mail size={16} /><input id="email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required autoFocus disabled={busy} /></div>
              <label className="web-label" htmlFor="password">Password</label>
              <div className="web-input-wrap"><LockKeyhole size={16} /><input id="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder={mode === 'register' ? 'At least 12 characters' : 'Your password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === 'register' ? 12 : 1} maxLength={200} disabled={busy} /></div>
              {mode === 'register' && (
                <>
                  <label className="web-label" htmlFor="confirm-password">Confirm password</label>
                  <div className="web-input-wrap"><LockKeyhole size={16} /><input id="confirm-password" type="password" autoComplete="new-password" placeholder="Enter your password again" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={12} maxLength={200} disabled={busy} /></div>
                </>
              )}
              {error && <div className="login-error" role="alert">{error}</div>}
              <button className="login-submit" type="submit" disabled={busy}>
                {busy
                  ? (mode === 'register' ? 'Creating account…' : 'Signing in…')
                  : <>{mode === 'register' ? 'Create owner account' : 'Sign in'} <ArrowRight size={17} /></>}
              </button>
            </form>
          )}
        </div>
        <div className="panel-footer">MAILPILOT <span>•</span> PERSONAL OUTREACH, MADE CLEAR</div>
      </section>
    </div>
  );
}
