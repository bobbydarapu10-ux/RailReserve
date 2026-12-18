import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  TrainFront,
  Mail,
  Lock,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Eye,
  EyeOff,
  ShieldCheck,
  Ticket,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const result = await login(email.trim(), password);
    setSubmitting(false);

    if (result.success) {
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(result.user.role === 'admin' ? '/admin' : '/dashboard', {
          replace: true
        });
      }
    } else {
      setError(result.message);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-6xl items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full gap-8 lg:grid-cols-12 lg:items-center animate-fade-in">
        {/* Left Brand Showcase */}
        <div className="hidden lg:col-span-6 lg:block pr-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
            <TrainFront size={14} />
            RailReserve Passenger & Operations Portal
          </div>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white leading-tight">
            Your gateway to{' '}
            <span className="bg-gradient-to-r from-indigo-400 to-sky-400 bg-clip-text text-transparent">
              smart rail travel
            </span>
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Sign in to access your personalized passenger dashboard, instant PNR boarding passes, and real-time seat reservations.
          </p>

          <div className="mt-8 space-y-4">
            <div className="glass-panel flex items-start gap-3.5 rounded-2xl p-4">
              <div className="rounded-xl bg-indigo-500/15 p-2.5 text-indigo-400">
                <Ticket size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">One-Tap Ticket Management</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  View upcoming trips, print e-tickets, or cancel bookings in seconds.
                </p>
              </div>
            </div>

            <div className="glass-panel flex items-start gap-3.5 rounded-2xl p-4">
              <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-400">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Role-Based Security</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  JWT-authenticated sessions with dedicated Customer and Admin portals.
                </p>
              </div>
            </div>

            <div className="glass-panel flex items-start gap-3.5 rounded-2xl p-4">
              <div className="rounded-xl bg-sky-500/15 p-2.5 text-sky-400">
                <Clock size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Real-Time Schedules</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Live seat counts and journey durations across express routes.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Login Card */}
        <div className="mx-auto w-full max-w-md lg:col-span-6">
          <div className="mb-6 text-center lg:hidden">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <TrainFront size={24} />
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Sign in to book train tickets or manage reservations
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 sm:p-8 shadow-2xl">
            <div className="mb-6 hidden lg:block">
              <h2 className="text-2xl font-extrabold text-white">Sign in to RailReserve</h2>
              <p className="mt-1 text-sm text-slate-400">
                Enter your credentials to continue
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-300 animate-fade-in">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500 disabled:opacity-60"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
                {!submitting && <ArrowRight size={16} />}
              </button>
            </form>

            {/* Demo credentials */}
            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Sparkles size={13} className="text-indigo-400" />
                <span>Quick Fill Demo Accounts</span>
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('customer@railreserve.com', 'Customer@123')}
                  className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-left text-xs transition-all hover:border-indigo-500/50 hover:bg-slate-800"
                >
                  <p className="font-semibold text-white">Customer</p>
                  <p className="truncate text-[11px] text-slate-400">customer@railreserve.com</p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@railreserve.com', 'Admin@123')}
                  className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-left text-xs transition-all hover:border-indigo-500/50 hover:bg-slate-800"
                >
                  <p className="font-semibold text-indigo-300">Admin</p>
                  <p className="truncate text-[11px] text-slate-400">admin@railreserve.com</p>
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-slate-400">
              New to RailReserve?{' '}
              <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
