import { useState } from 'react';
import { Navigate, useLocation, useNavigate, Link } from 'react-router';
import { Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, ErrorNote, Field } from '../../components/ui';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(form.email, form.password);
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-charcoal lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full border border-champagne/30" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-blush/20 blur-3xl" />
        <Link to="/" className="relative font-serif text-3xl tracking-[0.3em] text-cream">FAYORA</Link>
        <div className="relative">
          <h1 className="text-6xl leading-tight font-medium text-cream">Run your studio <em className="text-blush">beautifully.</em></h1>
          <p className="mt-5 max-w-md text-cream/60">Bookings, stylists, services, reviews and your gallery, all in one place.</p>
        </div>
        <p className="relative text-xs text-cream/40">FAYORA Beauty Studio · Staff dashboard</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <span className="flex size-12 items-center justify-center rounded-full bg-blush-soft"><Lock className="size-5 text-blush-deep" /></span>
          <div>
            <h2 className="text-4xl font-semibold">Staff sign in</h2>
            <p className="mt-1 text-sm text-charcoal-soft">Use your FAYORA dashboard account.</p>
          </div>
          <ErrorNote message={error} />
          <Field label="Email"><input className="input" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Password"><input className="input" type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Button type="submit" loading={loading} className="w-full">Sign in</Button>
          <p className="rounded-xl bg-white p-3 text-xs text-charcoal-soft">Demo: <strong>admin@fayora.co.zw</strong> or <strong>staff@fayora.co.zw</strong>, password <strong>Password123!</strong></p>
          <Link to="/" className="block text-center text-sm text-blush-deep">← Back to website</Link>
        </form>
      </div>
    </div>
  );
}
