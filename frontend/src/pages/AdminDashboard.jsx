import React, { useEffect, useMemo, useState } from 'react';
import {
  TrainFront,
  Ticket,
  IndianRupee,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  AlertCircle,
  CheckCircle2,
  XCircle,
  BarChart3,
  PieChart
} from 'lucide-react';
import api from '../services/api';
import Loader from '../components/Loader';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  ALL_DAYS,
  CLASS_TYPES,
  formatCurrency,
  formatDate
} from '../utils/formatters';

const createDefaultTrainForm = () => ({
  trainNumber: '',
  trainName: '',
  source: '',
  destination: '',
  departureTime: '',
  arrivalTime: '',
  daysOfOperation: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  classes: [
    { classType: 'Sleeper', totalSeats: 144, availableSeats: 144, fare: 650 },
    { classType: '3A', totalSeats: 72, availableSeats: 72, fare: 1650 }
  ]
});

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('trains'); // 'trains' | 'bookings'
  const [trains, setTrains] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [trainSearch, setTrainSearch] = useState('');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('All');

  // Train Add/Edit Modal state
  const [isTrainModalOpen, setIsTrainModalOpen] = useState(false);
  const [editingTrainId, setEditingTrainId] = useState(null);
  const [trainForm, setTrainForm] = useState(createDefaultTrainForm());
  const [savingTrain, setSavingTrain] = useState(false);
  const [formError, setFormError] = useState('');

  // Confirm Dialog states
  const [trainToDelete, setTrainToDelete] = useState(null);
  const [deletingTrain, setDeletingTrain] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [cancellingBooking, setCancellingBooking] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [trainsRes, bookingsRes] = await Promise.all([
        api.get('/trains'),
        api.get('/bookings')
      ]);
      setTrains(trainsRes.data.data || []);
      setBookings(bookingsRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch admin dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const stats = useMemo(() => {
    const confirmedBookings = bookings.filter(
      (b) => b.bookingStatus === 'Confirmed'
    );
    const totalRevenue = confirmedBookings.reduce(
      (sum, b) => sum + (b.totalFare || 0),
      0
    );
    const totalSeats = trains.reduce(
      (sum, t) =>
        sum + (t.classes?.reduce((s, c) => s + (c.totalSeats || 0), 0) || 0),
      0
    );
    const totalAvailableSeats = trains.reduce(
      (sum, t) =>
        sum + (t.classes?.reduce((s, c) => s + (c.availableSeats || 0), 0) || 0),
      0
    );
    const occupancyRate =
      totalSeats > 0
        ? Math.round(((totalSeats - totalAvailableSeats) / totalSeats) * 100)
        : 0;

    return {
      totalTrains: trains.length,
      totalBookings: bookings.length,
      confirmedCount: confirmedBookings.length,
      cancelledCount: bookings.length - confirmedBookings.length,
      totalRevenue,
      totalSeats,
      totalAvailableSeats,
      occupancyRate
    };
  }, [trains, bookings]);

  // Chart Analytics Data
  const analytics = useMemo(() => {
    const classStatsMap = {};
    CLASS_TYPES.forEach((type) => {
      classStatsMap[type] = { classType: type, revenue: 0, bookings: 0, seats: 0 };
    });

    bookings.forEach((b) => {
      if (b.bookingStatus !== 'Confirmed') return;
      const key = b.classType;
      if (!classStatsMap[key]) {
        classStatsMap[key] = { classType: key, revenue: 0, bookings: 0, seats: 0 };
      }
      classStatsMap[key].revenue += b.totalFare || 0;
      classStatsMap[key].bookings += 1;
      classStatsMap[key].seats += b.passengers?.length || 0;
    });

    const classBreakdown = Object.values(classStatsMap).filter(
      (item) => item.bookings > 0 || ['Sleeper', '3A', '2A', '1A'].includes(item.classType)
    );
    const maxClassRevenue = Math.max(1, ...classBreakdown.map((c) => c.revenue));

    // Train utilization top 5
    const trainUtilization = trains
      .map((t) => {
        const cap = t.classes?.reduce((s, c) => s + (c.totalSeats || 0), 0) || 0;
        const avail = t.classes?.reduce((s, c) => s + (c.availableSeats || 0), 0) || 0;
        const booked = Math.max(0, cap - avail);
        const pct = cap > 0 ? Math.round((booked / cap) * 100) : 0;
        return {
          id: t._id,
          label: `#${t.trainNumber} ${t.trainName}`,
          route: `${t.source} → ${t.destination}`,
          booked,
          cap,
          pct
        };
      })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5);

    const confirmedRatio =
      stats.totalBookings > 0
        ? Math.round((stats.confirmedCount / stats.totalBookings) * 100)
        : 0;

    return {
      classBreakdown,
      maxClassRevenue,
      trainUtilization,
      confirmedRatio
    };
  }, [bookings, trains, stats]);

  const filteredTrains = useMemo(() => {
    const term = trainSearch.trim().toLowerCase();
    if (!term) return trains;
    return trains.filter(
      (t) =>
        t.trainNumber.toLowerCase().includes(term) ||
        t.trainName.toLowerCase().includes(term) ||
        t.source.toLowerCase().includes(term) ||
        t.destination.toLowerCase().includes(term)
    );
  }, [trains, trainSearch]);

  const filteredBookings = useMemo(() => {
    const term = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchesStatus =
        bookingStatusFilter === 'All' || b.bookingStatus === bookingStatusFilter;
      const matchesTerm =
        !term ||
        b.pnr?.toLowerCase().includes(term) ||
        b.user?.name?.toLowerCase().includes(term) ||
        b.user?.email?.toLowerCase().includes(term) ||
        b.train?.trainName?.toLowerCase().includes(term) ||
        b.train?.trainNumber?.toLowerCase().includes(term);
      return matchesStatus && matchesTerm;
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const openCreateTrainModal = () => {
    setEditingTrainId(null);
    setTrainForm(createDefaultTrainForm());
    setFormError('');
    setIsTrainModalOpen(true);
  };

  const openEditTrainModal = (train) => {
    setEditingTrainId(train._id);
    setTrainForm({
      trainNumber: train.trainNumber,
      trainName: train.trainName,
      source: train.source,
      destination: train.destination,
      departureTime: train.departureTime,
      arrivalTime: train.arrivalTime,
      daysOfOperation: [...(train.daysOfOperation || [])],
      classes: train.classes.map((c) => ({ ...c }))
    });
    setFormError('');
    setIsTrainModalOpen(true);
  };

  const toggleOperatingDay = (day) => {
    setTrainForm((prev) => {
      const exists = prev.daysOfOperation.includes(day);
      const updated = exists
        ? prev.daysOfOperation.filter((d) => d !== day)
        : [...prev.daysOfOperation, day];
      return { ...prev, daysOfOperation: updated };
    });
  };

  const handleClassFieldChange = (index, field, value) => {
    setTrainForm((prev) => ({
      ...prev,
      classes: prev.classes.map((cls, idx) =>
        idx === index ? { ...cls, [field]: value } : cls
      )
    }));
  };

  const addClassRow = () => {
    const usedTypes = new Set(trainForm.classes.map((c) => c.classType));
    const nextType = CLASS_TYPES.find((t) => !usedTypes.has(t));
    if (!nextType) return;

    setTrainForm((prev) => ({
      ...prev,
      classes: [
        ...prev.classes,
        { classType: nextType, totalSeats: 72, availableSeats: 72, fare: 1200 }
      ]
    }));
  };

  const removeClassRow = (index) => {
    if (trainForm.classes.length <= 1) return;
    setTrainForm((prev) => ({
      ...prev,
      classes: prev.classes.filter((_, idx) => idx !== index)
    }));
  };

  const handleSaveTrain = async (e) => {
    e.preventDefault();
    setFormError('');

    if (trainForm.daysOfOperation.length === 0) {
      setFormError('Select at least one operating day.');
      return;
    }

    const classTypes = trainForm.classes.map((c) => c.classType);
    if (new Set(classTypes).size !== classTypes.length) {
      setFormError('Each travel class type on a train must be unique.');
      return;
    }

    for (const cls of trainForm.classes) {
      if (Number(cls.availableSeats) > Number(cls.totalSeats)) {
        setFormError(
          `Available seats cannot exceed total seats for ${cls.classType}.`
        );
        return;
      }
    }

    setSavingTrain(true);
    try {
      const payload = {
        ...trainForm,
        classes: trainForm.classes.map((cls) => ({
          classType: cls.classType,
          totalSeats: Number(cls.totalSeats),
          availableSeats: Number(cls.availableSeats),
          fare: Number(cls.fare)
        }))
      };

      if (editingTrainId) {
        const { data } = await api.put(`/trains/${editingTrainId}`, payload);
        setTrains((prev) =>
          prev.map((t) => (t._id === editingTrainId ? data.data : t))
        );
        setSuccessMsg(`Train #${data.data.trainNumber} updated successfully.`);
      } else {
        const { data } = await api.post('/trains', payload);
        setTrains((prev) => [...prev, data.data]);
        setSuccessMsg(`Train #${data.data.trainNumber} created successfully.`);
      }

      setIsTrainModalOpen(false);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to save train details.');
    } finally {
      setSavingTrain(false);
    }
  };

  const handleConfirmDeleteTrain = async () => {
    if (!trainToDelete) return;
    setDeletingTrain(true);
    try {
      await api.delete(`/trains/${trainToDelete._id}`);
      setTrains((prev) => prev.filter((t) => t._id !== trainToDelete._id));
      setSuccessMsg(`Train #${trainToDelete.trainNumber} deleted.`);
      setTrainToDelete(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete train.');
      setTrainToDelete(null);
    } finally {
      setDeletingTrain(false);
    }
  };

  const handleConfirmCancelBooking = async () => {
    if (!bookingToCancel) return;
    setCancellingBooking(true);
    try {
      const { data } = await api.put(`/bookings/${bookingToCancel._id}/cancel`);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingToCancel._id ? data.data : b))
      );
      const trainsRes = await api.get('/trains');
      setTrains(trainsRes.data.data || []);
      setSuccessMsg(`Booking PNR ${bookingToCancel.pnr} cancelled and seats restored.`);
      setBookingToCancel(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel booking.');
      setBookingToCancel(null);
    } finally {
      setCancellingBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader size="lg" label="Loading Admin Control Center..." />
      </div>
    );
  }

  // Donut SVG math (circumference = 2 * PI * 36 ≈ 226.19)
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const confirmedStroke = (analytics.confirmedRatio / 100) * circumference;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Admin Control Console
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Analytics, fleet schedules, seat quotas, and customer reservations overview.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateTrainModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500"
        >
          <Plus size={16} />
          <span>Add New Train</span>
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="mt-5 flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-200 hover:text-white">
            <X size={16} />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="mt-5 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            <span>{successMsg}</span>
          </div>
          <button
            onClick={() => setSuccessMsg('')}
            className="text-emerald-200 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Trains
            </span>
            <TrainFront size={18} className="text-indigo-400" />
          </div>
          <p className="mt-2 font-mono tabular-nums text-3xl font-extrabold text-white">
            {stats.totalTrains}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {stats.totalAvailableSeats} / {stats.totalSeats} seats open
          </p>
        </div>

        <div className="glass-panel glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Bookings
            </span>
            <Ticket size={18} className="text-sky-400" />
          </div>
          <p className="mt-2 font-mono tabular-nums text-3xl font-extrabold text-white">
            {stats.totalBookings}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {stats.confirmedCount} confirmed &bull; {stats.cancelledCount} cancelled
          </p>
        </div>

        <div className="glass-panel glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Fleet Occupancy
            </span>
            <PieChart size={18} className="text-emerald-400" />
          </div>
          <p className="mt-2 font-mono tabular-nums text-3xl font-extrabold text-emerald-300">
            {stats.occupancyRate}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500"
              style={{ width: `${stats.occupancyRate}%` }}
            />
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Confirmed Revenue
            </span>
            <IndianRupee size={18} className="text-amber-400" />
          </div>
          <p className="mt-2 font-mono tabular-nums text-3xl font-extrabold text-white">
            {formatCurrency(stats.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Excludes cancelled tickets</p>
        </div>
      </div>

      {/* Charts & Visual Analytics */}
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        {/* Booking Status Donut Chart */}
        <div className="glass-panel rounded-2xl p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Booking Status Ratio</h2>
            <PieChart size={16} className="text-indigo-400" />
          </div>
          <p className="text-xs text-slate-400">Confirmed vs cancelled reservations</p>

          <div className="mt-5 flex items-center justify-around gap-4">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="rgba(244, 63, 94, 0.35)"
                  strokeWidth="12"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="12"
                  strokeDasharray={`${confirmedStroke} ${circumference}`}
                  strokeLinecap="round"
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-lg font-extrabold text-white">
                  {analytics.confirmedRatio}%
                </span>
                <span className="text-[10px] text-slate-400">Confirmed</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <div>
                  <p className="font-semibold text-white">
                    Confirmed ({stats.confirmedCount})
                  </p>
                  <p className="text-slate-400">Active tickets</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
                <div>
                  <p className="font-semibold text-white">
                    Cancelled ({stats.cancelledCount})
                  </p>
                  <p className="text-slate-400">Seats restored</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Revenue by Class Bar Chart */}
        <div className="glass-panel rounded-2xl p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Revenue by Travel Class</h2>
            <BarChart3 size={16} className="text-sky-400" />
          </div>
          <p className="text-xs text-slate-400">Confirmed fare distribution</p>

          <div className="mt-4 space-y-3">
            {analytics.classBreakdown.map((item) => {
              const widthPct = Math.round((item.revenue / analytics.maxClassRevenue) * 100);
              return (
                <div key={item.classType} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">
                      {item.classType}{' '}
                      <span className="text-slate-400">({item.seats} pax)</span>
                    </span>
                    <span className="font-mono font-bold text-indigo-300">
                      {formatCurrency(item.revenue)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all duration-700"
                      style={{ width: `${Math.max(item.revenue > 0 ? 6 : 0, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Trains Seat Occupancy */}
        <div className="glass-panel rounded-2xl p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Top Trains by Occupancy</h2>
            <TrainFront size={16} className="text-emerald-400" />
          </div>
          <p className="text-xs text-slate-400">Booked vs total seat capacity</p>

          <div className="mt-4 space-y-3">
            {analytics.trainUtilization.length === 0 ? (
              <p className="text-xs text-slate-400">No trains available yet.</p>
            ) : (
              analytics.trainUtilization.map((item) => (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-slate-200">
                      {item.label}
                    </span>
                    <span className="shrink-0 font-mono text-emerald-300">
                      {item.pct}% ({item.booked}/{item.cap})
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700"
                      style={{ width: `${Math.max(item.booked > 0 ? 4 : 0, item.pct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex items-center gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('trains')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'trains'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <TrainFront size={16} />
          <span>Manage Trains ({trains.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'bookings'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Ticket size={16} />
          <span>Customer Bookings ({bookings.length})</span>
        </button>
      </div>

      {/* Tab Content: Trains */}
      {activeTab === 'trains' && (
        <section className="mt-6 space-y-4">
          <div className="relative max-w-sm">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={trainSearch}
              onChange={(e) => setTrainSearch(e.target.value)}
              placeholder="Filter trains by number, name, or route..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="glass-panel overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900/70 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Train</th>
                    <th className="px-5 py-3.5">Route & Schedule</th>
                    <th className="px-5 py-3.5">Days</th>
                    <th className="px-5 py-3.5">Classes & Availability</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredTrains.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                        No trains found.
                      </td>
                    </tr>
                  ) : (
                    filteredTrains.map((train) => (
                      <tr key={train._id} className="hover:bg-slate-900/50">
                        <td className="px-5 py-4 align-top">
                          <span className="font-mono text-xs font-bold text-indigo-400">
                            #{train.trainNumber}
                          </span>
                          <p className="font-semibold text-white">{train.trainName}</p>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <p className="font-medium text-slate-200">
                            {train.source} &rarr; {train.destination}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-400">
                            {train.departureTime} &ndash; {train.arrivalTime}
                          </p>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <div className="flex max-w-[170px] flex-wrap gap-1">
                            {train.daysOfOperation?.map((day) => (
                              <span
                                key={day}
                                className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300"
                              >
                                {day}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <div className="flex flex-wrap gap-1.5">
                            {train.classes?.map((cls) => (
                              <span
                                key={cls.classType}
                                className="rounded-lg border border-slate-700 bg-slate-900/80 px-2 py-1 text-xs"
                              >
                                <strong className="text-white">{cls.classType}</strong>{' '}
                                <span className="text-emerald-300">
                                  {cls.availableSeats}/{cls.totalSeats}
                                </span>{' '}
                                <span className="text-slate-400">
                                  ({formatCurrency(cls.fare)})
                                </span>
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right align-top">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditTrainModal(train)}
                              className="rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-slate-300 hover:border-indigo-500/40 hover:text-indigo-300"
                              title="Edit train"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setTrainToDelete(train)}
                              className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                              title="Delete train"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Tab Content: All Bookings */}
      {activeTab === 'bookings' && (
        <section className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              {['All', 'Confirmed', 'Cancelled'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setBookingStatusFilter(status)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    bookingStatusFilter === status
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-80">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Search PNR, customer email, or train..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="glass-panel overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900/70 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">PNR</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Train & Journey</th>
                    <th className="px-5 py-3.5">Passengers & Seats</th>
                    <th className="px-5 py-3.5">Fare</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                        No bookings match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredBookings.map((booking) => {
                      const isConfirmed = booking.bookingStatus === 'Confirmed';
                      return (
                        <tr key={booking._id} className="hover:bg-slate-900/50">
                          <td className="px-5 py-4 align-top font-mono text-xs font-bold text-indigo-300">
                            {booking.pnr}
                          </td>
                          <td className="px-5 py-4 align-top">
                            <p className="font-semibold text-white">
                              {booking.user?.name || 'Deleted User'}
                            </p>
                            <p className="text-xs text-slate-400">
                              {booking.user?.email || '—'}
                            </p>
                          </td>
                          <td className="px-5 py-4 align-top">
                            <p className="font-semibold text-white">
                              #{booking.train?.trainNumber || 'N/A'}{' '}
                              {booking.train?.trainName || 'Deleted Train'}
                            </p>
                            <p className="text-xs text-slate-400">
                              {formatDate(booking.journeyDate)} &bull; Class{' '}
                              <span className="text-slate-200">{booking.classType}</span>
                            </p>
                          </td>
                          <td className="px-5 py-4 align-top">
                            <div className="space-y-1">
                              {booking.passengers?.map((p, i) => (
                                <p key={i} className="text-xs text-slate-300">
                                  {p.name} ({p.age}/{p.gender.charAt(0)}){' '}
                                  <span className="font-mono text-indigo-300">
                                    [{p.seatNumber}]
                                  </span>
                                </p>
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-4 align-top font-mono font-bold text-white">
                            {formatCurrency(booking.totalFare)}
                          </td>
                          <td className="px-5 py-4 align-top">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                isConfirmed
                                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                                  : 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {booking.bookingStatus}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right align-top">
                            {isConfirmed ? (
                              <button
                                type="button"
                                onClick={() => setBookingToCancel(booking)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                              >
                                <XCircle size={13} />
                                <span>Cancel</span>
                              </button>
                            ) : (
                              <span className="text-xs text-slate-500">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Add / Edit Train Modal */}
      {isTrainModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel animate-scale-in flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/70 px-6 py-4">
              <h3 className="text-lg font-bold text-white">
                {editingTrainId ? 'Edit Train Details' : 'Add New Train'}
              </h3>
              <button
                type="button"
                onClick={() => setIsTrainModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTrain} className="flex-1 space-y-5 overflow-y-auto p-6">
              {formError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                  <AlertCircle size={16} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Train Number
                  </label>
                  <input
                    type="text"
                    value={trainForm.trainNumber}
                    onChange={(e) =>
                      setTrainForm((p) => ({ ...p, trainNumber: e.target.value }))
                    }
                    placeholder="e.g. 12951"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Train Name
                  </label>
                  <input
                    type="text"
                    value={trainForm.trainName}
                    onChange={(e) =>
                      setTrainForm((p) => ({ ...p, trainName: e.target.value }))
                    }
                    placeholder="e.g. Rajdhani Express"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Source Station
                  </label>
                  <input
                    type="text"
                    value={trainForm.source}
                    onChange={(e) =>
                      setTrainForm((p) => ({ ...p, source: e.target.value }))
                    }
                    placeholder="e.g. Mumbai Central"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Destination Station
                  </label>
                  <input
                    type="text"
                    value={trainForm.destination}
                    onChange={(e) =>
                      setTrainForm((p) => ({ ...p, destination: e.target.value }))
                    }
                    placeholder="e.g. New Delhi"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Departure Time
                  </label>
                  <input
                    type="text"
                    value={trainForm.departureTime}
                    onChange={(e) =>
                      setTrainForm((p) => ({ ...p, departureTime: e.target.value }))
                    }
                    placeholder="e.g. 17:00"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Arrival Time
                  </label>
                  <input
                    type="text"
                    value={trainForm.arrivalTime}
                    onChange={(e) =>
                      setTrainForm((p) => ({ ...p, arrivalTime: e.target.value }))
                    }
                    placeholder="e.g. 08:30"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Operating Days */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Days of Operation
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_DAYS.map((day) => {
                    const selected = trainForm.daysOfOperation.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleOperatingDay(day)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Travel Classes */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Travel Classes & Seat Quotas
                  </label>
                  <button
                    type="button"
                    onClick={addClassRow}
                    disabled={trainForm.classes.length >= CLASS_TYPES.length}
                    className="flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300 disabled:opacity-40"
                  >
                    <Plus size={14} />
                    Add Class
                  </button>
                </div>

                <div className="space-y-2.5">
                  {trainForm.classes.map((cls, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 items-end gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                    >
                      <div className="col-span-3">
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Class
                        </label>
                        <select
                          value={cls.classType}
                          onChange={(e) =>
                            handleClassFieldChange(idx, 'classType', e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white"
                        >
                          {CLASS_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-3">
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Total Seats
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={cls.totalSeats}
                          onChange={(e) =>
                            handleClassFieldChange(idx, 'totalSeats', e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                          required
                        />
                      </div>

                      <div className="col-span-3">
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Available
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={cls.availableSeats}
                          onChange={(e) =>
                            handleClassFieldChange(idx, 'availableSeats', e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                          required
                        />
                      </div>

                      <div className="col-span-2">
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Fare (₹)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={cls.fare}
                          onChange={(e) =>
                            handleClassFieldChange(idx, 'fare', e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                          required
                        />
                      </div>

                      <div className="col-span-1 flex justify-end">
                        {trainForm.classes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeClassRow(idx)}
                            className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => setIsTrainModalOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTrain}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50"
                >
                  {savingTrain
                    ? 'Saving...'
                    : editingTrainId
                      ? 'Save Changes'
                      : 'Create Train'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Train Dialog */}
      <ConfirmDialog
        isOpen={Boolean(trainToDelete)}
        title="Delete Train?"
        message={
          trainToDelete
            ? `Are you sure you want to permanently remove Train #${trainToDelete.trainNumber} (${trainToDelete.trainName})?`
            : ''
        }
        confirmText="Delete Train"
        loading={deletingTrain}
        onCancel={() => setTrainToDelete(null)}
        onConfirm={handleConfirmDeleteTrain}
      />

      {/* Admin Cancel Booking Dialog */}
      <ConfirmDialog
        isOpen={Boolean(bookingToCancel)}
        title="Cancel Customer Booking?"
        message={
          bookingToCancel
            ? `Cancel PNR ${bookingToCancel.pnr} for ${bookingToCancel.user?.name || 'this customer'} and restore ${bookingToCancel.passengers?.length || 0} seat(s)?`
            : ''
        }
        confirmText="Cancel Booking"
        loading={cancellingBooking}
        onCancel={() => setBookingToCancel(null)}
        onConfirm={handleConfirmCancelBooking}
      />
    </div>
  );
};

export default AdminDashboard;
