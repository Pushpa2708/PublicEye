import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiError } from '../lib/api.js';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'citizen', department: '', inviteCode: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError('');
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const user = isRegister
        ? await register({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          department: form.department,
          inviteCode: form.inviteCode
        })
        : await login({ email: form.email, password: form.password, role: form.role });
      const defaultPath = user.role === 'admin' ? '/admin/complaints' : '/dashboard';
      navigate(user.role === 'admin' ? defaultPath : location.state?.from?.pathname || defaultPath, { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError, 'We could not sign you in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link to="/" className="brand brand-light" aria-label="PublicEye home">
          <span className="brand-symbol"><Eye size={21} strokeWidth={2.2} /></span>
          <span>public<span>eye</span></span>
        </Link>
        <div className="story-copy">
          <span className="eyebrow eyebrow-light"><Sparkles size={14} /> A city that listens</span>
          <h1>Small reports.<br />Meaningful change.</h1>
          <p>Make your neighborhood better, one thoughtful report at a time. Follow every issue from the first update to the fix.</p>
        </div>
        <div className="story-proof">
          <div className="proof-icon"><MapPin size={19} /></div>
          <div><strong>Every street matters</strong><span>Local voices, visible progress</span></div>
          <ShieldCheck className="proof-shield" size={22} />
        </div>
        <div className="story-orbit orbit-one" />
        <div className="story-orbit orbit-two" />
        <div className="story-spark spark-one">✳</div>
        <div className="story-spark spark-two">✳</div>
      </section>

      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <span className="brand-symbol"><Eye size={20} /></span>
            <strong>public<span>eye</span></strong>
          </div>
          <div className="auth-heading">
            <span className="eyebrow">{isRegister ? 'JOIN YOUR COMMUNITY' : 'WELCOME BACK'}</span>
            <h2>{isRegister ? 'Create your account' : 'Good to see you again.'}</h2>
            <p>{isRegister ? 'Your voice can help shape a better city.' : 'Sign in to pick up where you left off.'}</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <fieldset className="role-picker">
              <legend>Choose your account type</legend>
              <button
                aria-pressed={form.role === 'citizen'}
                className={form.role === 'citizen' ? 'role-option role-option-active' : 'role-option'}
                onClick={() => setForm((current) => ({ ...current, role: 'citizen', department: '', inviteCode: '' }))}
                type="button"
              >
                Citizen
              </button>
              <button
                aria-pressed={form.role === 'admin'}
                className={form.role === 'admin' ? 'role-option role-option-active' : 'role-option'}
                onClick={() => setForm((current) => ({ ...current, role: 'admin' }))}
                type="button"
              >
                Municipal Admin
              </button>
            </fieldset>
            {isRegister && (
              <label className="field">
                <span>Full name</span>
                <input
                  autoComplete="name"
                  name="name"
                  onChange={updateField}
                  placeholder="e.g. Alex Morgan"
                  required
                  value={form.name}
                />
              </label>
            )}
            <label className="field">
              <span>Email address</span>
              <input
                autoComplete="email"
                name="email"
                onChange={updateField}
                placeholder="you@example.com"
                required
                type="email"
                value={form.email}
              />
            </label>
            {isRegister && form.role === 'admin' && (
              <label className="field">
                <span>Department</span>
                <select
                  name="department"
                  onChange={updateField}
                  required
                  value={form.department}
                >
                  <option disabled value="">Select your department</option>
                  {['Public Works', 'Sanitation', 'Water & Utilities', 'Street Lighting', 'Parks & Recreation', 'Transportation', 'Other'].map((department) => <option key={department}>{department}</option>)}
                </select>
              </label>
            )}
            {isRegister && form.role === 'admin' && (
              <label className="field">
                <span>Municipal Invite Code</span>
                <input
                  autoComplete="new-password"
                  name="inviteCode"
                  onChange={updateField}
                  placeholder="Enter your municipal invite code"
                  required
                  type="password"
                  value={form.inviteCode}
                />
              </label>
            )}
            <label className="field">
              <span>Password</span>
              <span className="password-input">
                <input
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  minLength={isRegister ? 8 : undefined}
                  name="password"
                  onChange={updateField}
                  placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                />
                <button
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="password-toggle"
                  onClick={() => setShowPassword((showing) => !showing)}
                  type="button"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>

            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button button-primary auth-submit" disabled={submitting} type="submit">
              {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already part of PublicEye?' : 'New to PublicEye?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <p className="auth-admin-note">
            {isRegister
              ? 'Municipal Admin registration requires a valid invite code from your city administrator.'
              : 'Municipal officers can sign in to review and resolve citizen reports.'}
          </p>
        </div>
      </section>
    </main>
  );
}
