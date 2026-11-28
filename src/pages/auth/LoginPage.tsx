import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthContext } from '@/context/AuthContext';
import { ar } from '@/i18n/ar';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyAdminCredentials } = useAuthContext();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (await verifyAdminCredentials(email, password)) {
        const destination = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';
        navigate(destination, { replace: true });
      } else {
        setError(ar.auth.loginError || 'بيانات الدخول غير صحيحة');
      }
    } catch {
      setError(ar.auth.loginError || 'حدث خطأ أثناء تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand"><h1>{ar.app.name}</h1><p>{ar.app.subtitle}</p></div>
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">{ar.auth.email}</label>
            <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" dir="ltr" />
          </div>
          <div className="form-group">
            <label htmlFor="password">{ar.auth.password}</label>
            <input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" dir="ltr" />
          </div>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? ar.common.loading : ar.auth.login}</button>
        </form>
      </div>
    </div>
  );
}