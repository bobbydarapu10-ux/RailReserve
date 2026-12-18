import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  ArrowLeftRight,
  TrainFront,
  RotateCcw,
  AlertCircle,
  ShieldCheck,
  Zap,
  Ticket,
  SlidersHorizontal
} from 'lucide-react';
import api from '../services/api';
import TrainCard from '../components/TrainCard';
import BookingModal from '../components/BookingModal';
import Loader from '../components/Loader';
import {
  CLASS_TYPES,
  getTodayDateInput,
  getTrainMinFare,
  getTrainTotalAvailableSeats
} from '../utils/formatters';

const POPULAR_ROUTES = [
  { source: 'Mumbai Central', destination: 'New Delhi', tag: 'Rajdhani Corridor' },
  { source: 'New Delhi', destination: 'Chennai Central', tag: 'North–South Express' },
  { source: 'Bengaluru', destination: 'New Delhi', tag: 'Karnataka Line' },
  { source: 'Pune', destination: 'Mumbai CSMT', tag: 'Deccan Intercity' }
];

const Home = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialSource = searchParams.get('source') || '';
  const initialDestination = searchParams.get('destination') || '';
  const initialDate = searchParams.get('date') || '';

  const [source, setSource] = useState(initialSource);
  const [destination, setDestination] = useState(initialDestination);
  const [date, setDate] = useState(initialDate);
  const [trains, setTrains] = useState([]);
  const [stationSuggestions, setStationSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewTrain, setPreviewTrain] = useState(null);
  const [swapped, setSwapped] = useState(false);

  // Client-side sort & class filter
  const [sortBy, setSortBy] = useState('departure'); // 'departure' | 'fare' | 'seats'
  const [classFilter, setClassFilter] = useState('All');

  const fetchTrains = async (filters = {}) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.source?.trim()) params.source = filters.source.trim();
      if (filters.destination?.trim()) params.destination = filters.destination.trim();
      if (filters.date?.trim()) params.date = filters.date.trim();

      const { data } = await api.get('/trains', { params });
      const fetched = data.data || [];
      setTrains(fetched);

      // Build station autocomplete list on unfiltered or initial loads
      if (stationSuggestions.length === 0 && fetched.length > 0) {
        const names = new Set();
        fetched.forEach((t) => {
          if (t.source) names.add(t.source);
          if (t.destination) names.add(t.destination);
        });
        setStationSuggestions([...names].sort());
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load trains. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrains({
      source: initialSource,
      destination: initialDestination,
      date: initialDate
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const displayedTrains = useMemo(() => {
    let list = [...trains];

    if (classFilter !== 'All') {
      list = list.filter((t) =>
        t.classes?.some((c) => c.classType === classFilter && c.availableSeats > 0)
      );
    }

    list.sort((a, b) => {
      if (sortBy === 'fare') {
        return getTrainMinFare(a) - getTrainMinFare(b);
      }
      if (sortBy === 'seats') {
        return getTrainTotalAvailableSeats(b) - getTrainTotalAvailableSeats(a);
      }
      return (a.departureTime || '').localeCompare(b.departureTime || '');
    });

    return list;
  }, [trains, sortBy, classFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchTrains({ source, destination, date });
  };

  const handleSwapStations = () => {
    setSwapped((prev) => !prev);
    setSource(destination);
    setDestination(source);
  };

  const handleReset = () => {
    setSource('');
    setDestination('');
    setDate('');
    setClassFilter('All');
    setSortBy('departure');
    fetchTrains({});
  };

  const handlePopularRoute = (route) => {
    setSource(route.source);
    setDestination(route.destination);
    fetchTrains({ source: route.source, destination: route.destination, date });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero & Search Panel */}
      <section className="rail-grid-bg relative overflow-hidden rounded-3xl border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-indigo-950/65 p-6 sm:p-10 shadow-2xl animate-fade-in">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
            <TrainFront size={13} />
            Real-Time Seat Matrix & Instant PNR Ticketing
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl leading-[1.12]">
            Seamless railway travel,{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
              reserved in seconds
            </span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base max-w-2xl">
            Search express corridors, compare departure timings, durations, and fares across Sleeper, 3A, 2A, 1A, and Chair Car classes.
          </p>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Zap size={14} className="text-amber-400" />
              Instant 10-Char PNR
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-400" />
              Atomic Seat Protection
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Ticket size={14} className="text-sky-400" />
              One-Click Cancellation
            </span>
          </div>
        </div>

        {/* Search Form */}
        <form
          onSubmit={handleSearch}
          className="relative mt-8 grid gap-3 rounded-2xl border border-slate-700/70 bg-slate-950/85 p-4 shadow-xl md:grid-cols-12 md:items-end"
        >
          <div className="md:col-span-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              From Station
            </label>
            <div className="relative">
              <MapPin
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-400"
              />
              <input
                type="text"
                list="railreserve-stations"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g. Mumbai Central"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="flex justify-center md:col-span-1 md:pb-0.5">
            <button
              type="button"
              onClick={handleSwapStations}
              title="Swap source and destination"
              className="rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-slate-300 transition-all hover:border-indigo-500/50 hover:bg-indigo-500/10 hover:text-indigo-300"
            >
              <ArrowLeftRight
                size={16}
                className={`transition-transform duration-300 ${swapped ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              To Station
            </label>
            <div className="relative">
              <MapPin
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-400"
              />
              <input
                type="text"
                list="railreserve-stations"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. New Delhi"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Journey Date
            </label>
            <div className="relative">
              <Calendar
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="date"
                min={getTodayDateInput()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-sm text-white transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="flex gap-2 md:col-span-2">
            <button
              type="submit"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all hover:-translate-y-0.5 hover:bg-indigo-500"
            >
              <Search size={16} />
              <span>Search</span>
            </button>
            {(source || destination || date || classFilter !== 'All') && (
              <button
                type="button"
                onClick={handleReset}
                title="Reset all filters"
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw size={16} />
              </button>
            )}
          </div>

          <datalist id="railreserve-stations">
            {stationSuggestions.map((station) => (
              <option key={station} value={station} />
            ))}
          </datalist>
        </form>

        {/* Popular Routes */}
        <div className="relative mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1">
            Popular Corridors:
          </span>
          {POPULAR_ROUTES.map((route) => (
            <button
              key={`${route.source}-${route.destination}`}
              type="button"
              onClick={() => handlePopularRoute(route)}
              className="rounded-full border border-slate-700/80 bg-slate-900/75 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-all hover:border-indigo-500/50 hover:bg-indigo-500/15 hover:text-indigo-200"
            >
              {route.source} &rarr; {route.destination}
            </button>
          ))}
        </div>
      </section>

      {/* Results Toolbar */}
      <section className="mt-8">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
              <span>Available Trains</span>
              {!loading && (
                <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-300">
                  {displayedTrains.length}
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select any seat class badge to proceed directly to passenger details
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Class Quick Filter */}
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/70 p-1">
              {['All', ...CLASS_TYPES].map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassFilter(cls)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    classFilter === cls
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5">
              <SlidersHorizontal size={14} className="text-indigo-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort trains"
                className="bg-transparent text-xs font-semibold text-slate-200 focus:outline-none"
              >
                <option value="departure" className="bg-slate-900">
                  Sort: Departure Time
                </option>
                <option value="fare" className="bg-slate-900">
                  Sort: Lowest Fare
                </option>
                <option value="seats" className="bg-slate-900">
                  Sort: Most Seats
                </option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-16">
            <Loader size="lg" label="Searching railway schedules..." />
          </div>
        ) : displayedTrains.length === 0 ? (
          <div className="glass-panel rounded-2xl p-12 text-center animate-fade-in">
            <TrainFront size={42} className="mx-auto text-slate-600" />
            <h3 className="mt-4 text-lg font-bold text-white">No trains matched your filters</h3>
            <p className="mt-1.5 text-sm text-slate-400">
              Try adjusting your source/destination stations, class filter, or clearing the journey date.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Show All Trains
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedTrains.map((train) => (
              <TrainCard
                key={train._id}
                train={train}
                selectedDate={date}
                onQuickPreview={(t) => setPreviewTrain(t)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Feature Highlights Strip */}
      <section className="mt-14 grid gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Zap size={20} />
          </div>
          <h3 className="mt-3 text-base font-bold text-white">Instant PNR Allocation</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Receive an auto-generated 10-character PNR and coach-berth seat assignments immediately upon confirmation.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <ShieldCheck size={20} />
          </div>
          <h3 className="mt-3 text-base font-bold text-white">Live Inventory Consistency</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Atomic seat updates ensure displayed seat counts across Sleeper, 3A, 2A, 1A, and CC stay accurate in real time.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <Ticket size={20} />
          </div>
          <h3 className="mt-3 text-base font-bold text-white">Flexible E-Ticket Management</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Inspect printable electronic reservation slips or cancel trips with instant seat restoration from your dashboard.
          </p>
        </div>
      </section>

      {/* Train Schedule Preview Modal */}
      <BookingModal
        isOpen={Boolean(previewTrain)}
        onClose={() => setPreviewTrain(null)}
        mode="preview"
        train={previewTrain}
        journeyDate={date}
        onProceedToBook={() => {
          const targetId = previewTrain._id;
          setPreviewTrain(null);
          navigate(`/book/${targetId}${date ? `?date=${date}` : ''}`);
        }}
      />
    </div>
  );
};

export default Home;
