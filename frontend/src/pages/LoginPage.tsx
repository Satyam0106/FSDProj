import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      const from = (location.state as any)?.from || '/';
      navigate(from);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCustomer = () => {
    setEmail('rahul.sharma@payflowtest.dev');
    setPassword('Password123!');
  };

  const fillDemoMerchant = () => {
    setEmail('merchant@threadly.dev');
    setPassword('Password123!');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 font-body">
      <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 border border-outline-variant/40 shadow-xl space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block text-2xl font-bold font-headline tracking-tight text-primary">
            Threadly
          </Link>
          <h1 className="text-xl font-bold font-headline text-primary mt-2">Welcome Back</h1>
          <p className="text-xs text-outline mt-1">Sign in to your PayFlow sandbox account</p>
        </div>

        {error && (
          <div className="p-3 bg-error-container/60 border border-error/20 rounded-xl text-error text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-primary mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rahul.sharma@payflowtest.dev"
              className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant/60 focus:border-secondary focus:ring-2 focus:ring-secondary/20 text-xs sm:text-sm text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant/60 focus:border-secondary focus:ring-2 focus:ring-secondary/20 text-xs sm:text-sm text-on-surface"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-primary text-on-primary font-semibold text-xs sm:text-sm hover:bg-primary/90 transition-all active:scale-[0.99] shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading && <span className="material-symbols-outlined text-sm animate-spin">sync</span>}
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Demo Credentials Quick-Fill Module */}
        <div className="pt-4 border-t border-outline-variant/30 space-y-2">
          <p className="font-code text-[11px] text-outline text-center uppercase tracking-wider font-semibold">
            ⚡ Quick-Fill Sandbox Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={fillDemoCustomer}
              className="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 text-[11px] font-code text-on-surface text-center transition-colors"
            >
              Demo Customer
            </button>
            <button
              type="button"
              onClick={fillDemoMerchant}
              className="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 text-[11px] font-code text-on-surface text-center transition-colors"
            >
              Demo Merchant
            </button>
          </div>
        </div>

        <div className="text-center pt-2">
          <p className="text-xs text-outline">
            Don't have an account?{' '}
            <Link to="/register" className="text-secondary font-semibold hover:underline">
              Register now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
