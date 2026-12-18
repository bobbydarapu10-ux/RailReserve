import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrainFront,
  Ticket,
  Users,
  IndianRupee,
  Calendar,
  ArrowRight,
  Search,
  MapPin,
  Clock,
  Sparkles,
  FileText,
  AlertCircle,
  Download
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import BookingModal from '../components/BookingModal';
import generateTicketPDF from '../utils/generateTicketPDF';
import {
  calculateDuration,
  formatCurrency,
  formatDate,
  formatShortDate,
  getTodayDateInput,
  getTrainMinFare,
  getTrainTotalAvailableSeats
} from '../utils/formatters';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [quickSearch, setQuickSearch] = useState({
    source: '',
    destination: '',
    date: ''
  });

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const [bookingsRes, trainsRes] = await Promise.all([
          api.get('/bookings/my-bookings'),
          api.get('/trains')
        ]);
        setBookings(bookingsRes.data.data || []);
        setTrains(trainsRes.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
    );

    const confirmed = bookings.filter((b) => b.bookingStatus === 'Confirmed');
    const upcoming = confirmed
      .filter((b) => new Date(b.journeyDate) >= todayUtc)
      .sort((a, b) => new Date(a.journeyDate) - new Date(b.journeyDate));

    const totalPassengers = confirmed.reduce(
      (sum, b) => sum + (b.passengers?.length || 0),
      0
    );
    const totalSpent = confirmed.reduce((sum, b) => sum + (b.totalFare || 0), 0);

    return {
      upcomingCount: upcoming.length,
      confirmedCount: confirmed.length,
      totalPassengers,
      totalSpent,
      nextTrip: upcoming[0] || confirmed[0] || null
    };
  }, [bookings]);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickSearch.source.trim()) params.set('source', quickSearch.source.trim());
    if (quickSearch.destination.trim()) {
      params.set('destination', quickSearch.destination.trim());
    }
    if (quickSearch.date.trim()) params.set('date', quickSearch.date.trim());
    const qs = params.toString();
    navigate(`/${qs ? `?${qs}` : ''}`);
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader size="lg" label="Loading your passenger dashboard..." />
      </div>
    );
  }

  const nextTripDuration = stats.nextTrip?.train
    ? calculateDuration(
        stats.nextTrip.train.departureTime,
        stats.nextTrip.train.arrivalTime
      )
    : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      {/* Welcome Banner */}
      <section className="rail-grid-bg relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/60 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Sparkles size={13} />
              Passenger Command Center
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
              Welcome back, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Manage upcoming trips, search express routes, and access your e-tickets in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/my-bookings"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <Ticket size={16} />
              <span>My Bookings</span>
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500"
            >
              <Search size={16} />
              <span>Book New Ticket</span>
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Grid */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Upcoming Trips
            </span>
            <Calendar size={18} className="text-indigo-400" />
          </div>
          <p className="mt-2 font-mono tabular-nums text-3xl font-extrabold text-white">
            {stats.upcomingCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">Scheduled confirmed journeys</p>
        </div>

        <div className="glass-panel glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Confirmed Tickets
            </span>
            <Ticket size={18} className="text-emerald-400" />
          </div>
          <p className="mt-2 font-mono tabular-nums text-3xl font-extrabold text-emerald-300">
            {stats.confirmedCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">Out of {bookings.length} total bookings</p>
        </div>

        <div className="glass-panel glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Passengers Booked
            </span>
            <Users size={18} className="text-sky-400" />
          </div>
          <p className="mt-2 font-mono tabular-nums text-3xl font-extrabold text-white">
            {stats.totalPassengers}
          </p>
          <p className="mt-1 text-xs text-slate-400">Confirmed seats reserved</p>
        </div>

        <div className="glass-panel glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Fare Spent
            </span>
            <IndianRupee size={18} className="text-amber-400" />
          </div>
          <p className="mt-2 font-mono tabular-nums text-3xl font-extrabold text-white">
            {formatCurrency(stats.totalSpent)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Across active reservations</p>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Next Journey + Recent Bookings */}
        <div className="space-y-6 lg:col-span-7">
          {/* Next Upcoming Journey Spotlight */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Next Journey Spotlight</h2>
              <Link
                to="/my-bookings"
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
              >
                View all &rarr;
              </Link>
            </div>

            {stats.nextTrip ? (
              <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-slate-900/90 to-indigo-950/35 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <span className="font-mono text-xs font-bold text-indigo-400">
                      PNR {stats.nextTrip.pnr}
                    </span>
                    <h3 className="text-lg font-bold text-white">
                      #{stats.nextTrip.train?.trainNumber} {stats.nextTrip.train?.trainName}
                    </h3>
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                    {stats.nextTrip.classType} &bull; {stats.nextTrip.passengers?.length} Pax
                  </span>
                </div>

                {stats.nextTrip.train && (
                  <div className="mt-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-xl font-bold text-white">
                        {stats.nextTrip.train.departureTime}
                      </p>
                      <p className="text-xs text-slate-300">{stats.nextTrip.train.source}</p>
                    </div>

                    <div className="flex flex-col items-center">
                      {nextTripDuration && (
                        <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
                          <Clock size={11} />
                          {nextTripDuration.label}
                        </span>
                      )}
                      <ArrowRight size={16} className="text-indigo-400" />
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-xl font-bold text-white">
                        {stats.nextTrip.train.arrivalTime}
                      </p>
                      <p className="text-xs text-slate-300">
                        {stats.nextTrip.train.destination}
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <Calendar size={14} className="text-indigo-400" />
                    <span>{formatDate(stats.nextTrip.journeyDate)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => generateTicketPDF(stats.nextTrip)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
                    >
                      <Download size={14} />
                      <span>Download PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(stats.nextTrip)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      <FileText size={14} />
                      <span>View E-Ticket & QR</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center">
                <Ticket size={32} className="mx-auto text-slate-600" />
                <p className="mt-3 text-sm font-semibold text-white">
                  No confirmed trips yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Search trains using the quick finder to reserve your next trip.
                </p>
              </div>
            )}
          </div>

          {/* Recent Bookings List */}
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="mb-4 text-lg font-bold text-white">Recent Activity</h2>
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-400">
                Your recent ticket reservations will appear here.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {bookings.slice(0, 4).map((b) => (
                  <div
                    key={b._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-300">
                          {b.pnr}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {b.train?.trainName || 'Train'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {formatShortDate(b.journeyDate)} &bull; {b.classType} &bull;{' '}
                        {b.passengers?.length} passenger(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          b.bookingStatus === 'Confirmed'
                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                            : 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {b.bookingStatus}
                      </span>
                      <span className="font-mono text-sm font-bold text-white">
                        {formatCurrency(b.totalFare)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 5 cols: Quick Search + Recommended Trains */}
        <div className="space-y-6 lg:col-span-5">
          {/* Quick Train Search */}
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white">Quick Train Search</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Jump straight to matching schedules and live seats
            </p>

            <form onSubmit={handleQuickSearch} className="mt-4 space-y-3">
              <div className="relative">
                <MapPin
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-400"
                />
                <input
                  type="text"
                  value={quickSearch.source}
                  onChange={(e) =>
                    setQuickSearch((p) => ({ ...p, source: e.target.value }))
                  }
                  placeholder="From station (e.g. Mumbai Central)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="relative">
                <MapPin
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-400"
                />
                <input
                  type="text"
                  value={quickSearch.destination}
                  onChange={(e) =>
                    setQuickSearch((p) => ({ ...p, destination: e.target.value }))
                  }
                  placeholder="To station (e.g. New Delhi)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="relative">
                <Calendar
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="date"
                  min={getTodayDateInput()}
                  value={quickSearch.date}
                  onChange={(e) =>
                    setQuickSearch((p) => ({ ...p, date: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
              >
                <Search size={15} />
                <span>Find Trains</span>
              </button>
            </form>
          </div>

          {/* Popular Trains Ready to Book */}
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="mb-4 text-lg font-bold text-white">Popular Express Trains</h2>
            <div className="space-y-3">
              {trains.slice(0, 4).map((train) => {
                const dur = calculateDuration(train.departureTime, train.arrivalTime);
                const avail = getTrainTotalAvailableSeats(train);
                const minFare = getTrainMinFare(train);

                return (
                  <div
                    key={train._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/65 p-3.5 transition-colors hover:border-indigo-500/35"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <TrainFront size={14} className="text-indigo-400 shrink-0" />
                        <p className="truncate text-sm font-bold text-white">
                          {train.trainName}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {train.source} &rarr; {train.destination} ({dur.label})
                      </p>
                      <p className="mt-1 text-[11px] text-emerald-300">
                        {avail} seats &bull; From {formatCurrency(minFare)}
                      </p>
                    </div>
                    <Link
                      to={`/book/${train._id}`}
                      className="shrink-0 rounded-lg bg-indigo-600/90 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      Book
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <BookingModal
        isOpen={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        mode="ticket"
        booking={selectedTicket}
      />
    </div>
  );
};

export default CustomerDashboard;
