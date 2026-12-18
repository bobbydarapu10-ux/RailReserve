import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User as UserIcon,
  Mail,
  ShieldCheck,
  Calendar,
  Ticket,
  LogOut,
  LayoutDashboard,
  TrainFront,
  AlertCircle
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import { formatCurrency, formatDate } from '../utils/formatters';

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(user);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setError('');
      try {
        const [meRes, bookingsRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/bookings/my-bookings')
        ]);
        setProfile(meRes.data.data);
        setBookings(bookingsRes.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load profile details.');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const stats = useMemo(() => {
    const confirmed = bookings.filter((b) => b.bookingStatus === 'Confirmed');
    const totalSpent = confirmed.reduce((sum, b) => sum + (b.totalFare || 0), 0);
    return {
      total: bookings.length,
      confirmed: confirmed.length,
      cancelled: bookings.length - confirmed.length,
      totalSpent
    };
  }, [bookings]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader size="lg" label="Loading your profile..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            User Profile
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Account details, role permissions, and travel activity summary.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Profile Identity Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-slate-800 pb-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-2xl font-extrabold text-white shadow-lg shadow-indigo-500/25">
              {profile?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-bold text-white">{profile?.name}</h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                    profile?.role === 'admin'
                      ? 'border-indigo-500/40 bg-indigo-500/20 text-indigo-300'
                      : 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {profile?.role}
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-300">
                <Mail size={14} className="text-slate-400" />
                {profile?.email}
              </p>
            </div>
          </div>

          {profile?.createdAt && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-xs text-slate-300">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Calendar size={13} className="text-indigo-400" />
                Member Since
              </span>
              <p className="mt-0.5 font-semibold text-white">
                {formatDate(profile.createdAt)}
              </p>
            </div>
          )}
        </div>

        {/* Account Details */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Bookings
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-white">
              {stats.total}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {stats.confirmed} confirmed &bull; {stats.cancelled} cancelled
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Fare Spent
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-300">
              {formatCurrency(stats.totalSpent)}
            </p>
            <p className="mt-1 text-xs text-slate-400">Active confirmed bookings</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Access Level
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-indigo-300">
              {profile?.role === 'admin' ? (
                <ShieldCheck size={18} />
              ) : (
                <UserIcon size={18} />
              )}
              <span className="capitalize">{profile?.role}</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">JWT Authenticated Session</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-800 pt-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
          >
            <LayoutDashboard size={16} />
            <span>Passenger Dashboard</span>
          </Link>
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Ticket size={16} />
            <span>My Bookings</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
          >
            <TrainFront size={16} />
            <span>Search Trains</span>
          </Link>
          {profile?.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/35 bg-indigo-500/15 px-4 py-2.5 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/25"
            >
              <ShieldCheck size={16} />
              <span>Admin Console</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
