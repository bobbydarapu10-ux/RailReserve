import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Plus,
  Trash2,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  TrainFront,
  Clock
} from 'lucide-react';
import api from '../services/api';
import SeatClassBadge from '../components/SeatClassBadge';
import BookingModal from '../components/BookingModal';
import Loader from '../components/Loader';
import {
  CLASS_LABELS,
  calculateDuration,
  formatCurrency,
  getTodayDateInput,
  getWeekdayFromDateInput
} from '../utils/formatters';

const createEmptyPassenger = () => ({
  name: '',
  age: '',
  gender: 'Male'
});

const BookTicket = () => {
  const { trainId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialDate = searchParams.get('date') || getTodayDateInput();
  const initialClass = searchParams.get('class') || '';

  const [train, setTrain] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [journeyDate, setJourneyDate] = useState(initialDate);
  const [selectedClass, setSelectedClass] = useState(initialClass);
  const [passengers, setPassengers] = useState([createEmptyPassenger()]);

  const [modalMode, setModalMode] = useState(null); // null | 'confirm'
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadTrain = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/trains/${trainId}`);
        const fetchedTrain = data.data;
        setTrain(fetchedTrain);

        if (!initialClass && fetchedTrain.classes?.length > 0) {
          const firstAvailable =
            fetchedTrain.classes.find((c) => c.availableSeats > 0) ||
            fetchedTrain.classes[0];
          setSelectedClass(firstAvailable.classType);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load train details.');
      } finally {
        setLoading(false);
      }
    };

    loadTrain();
  }, [trainId, initialClass]);

  const activeClassObj = useMemo(() => {
    if (!train?.classes) return null;
    return train.classes.find((c) => c.classType === selectedClass) || null;
  }, [train, selectedClass]);

  const selectedWeekday = getWeekdayFromDateInput(journeyDate);
  const runsOnSelectedDate =
    !selectedWeekday || !train?.daysOfOperation
      ? true
      : train.daysOfOperation.includes(selectedWeekday);

  const duration = train
    ? calculateDuration(train.departureTime, train.arrivalTime)
    : null;

  const totalFare = activeClassObj ? activeClassObj.fare * passengers.length : 0;

  const handlePassengerChange = (index, field, value) => {
    setPassengers((prev) =>
      prev.map((p, idx) => (idx === index ? { ...p, [field]: value } : p))
    );
  };

  const handleAddPassenger = () => {
    if (passengers.length >= 6) return;
    if (activeClassObj && passengers.length >= activeClassObj.availableSeats) return;
    setPassengers((prev) => [...prev, createEmptyPassenger()]);
  };

  const handleRemovePassenger = (index) => {
    if (passengers.length <= 1) return;
    setPassengers((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleReviewBooking = (e) => {
    e.preventDefault();
    setError('');

    if (!journeyDate) {
      setError('Please select a journey date.');
      return;
    }

    if (!runsOnSelectedDate) {
      setError(
        `This train does not run on ${selectedWeekday}. Operating days: ${train.daysOfOperation.join(', ')}.`
      );
      return;
    }

    if (!activeClassObj) {
      setError('Please select a travel class.');
      return;
    }

    if (activeClassObj.availableSeats < passengers.length) {
      setError(
        `Only ${activeClassObj.availableSeats} seat(s) available in ${activeClassObj.classType}.`
      );
      return;
    }

    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      if (!p.name.trim()) {
        setError(`Please enter the name for Passenger ${i + 1}.`);
        return;
      }
      const ageNum = Number(p.age);
      if (!ageNum || ageNum < 1 || ageNum > 120) {
        setError(`Please enter a valid age (1–120) for Passenger ${i + 1}.`);
        return;
      }
    }

    setModalMode('confirm');
  };

  const handleConfirmBooking = async () => {
    setSubmitting(true);
    setError('');

    try {
      const { data } = await api.post('/bookings', {
        trainId: train._id,
        journeyDate,
        classType: selectedClass,
        passengers: passengers.map((p) => ({
          name: p.name.trim(),
          age: Number(p.age),
          gender: p.gender
        }))
      });

      setModalMode(null);
      navigate(`/booking-confirmation/${data.data._id}`, {
        state: { booking: data.data },
        replace: true
      });
    } catch (err) {
      setModalMode(null);
      setError(err.response?.data?.message || 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader size="lg" label="Loading train schedule..." />
      </div>
    );
  }

  if (!train) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="glass-panel rounded-2xl p-8">
          <AlertCircle size={40} className="mx-auto text-rose-400" />
          <h2 className="mt-3 text-xl font-bold text-white">Train Not Found</h2>
          <p className="mt-1 text-sm text-slate-400">{error}</p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <ArrowLeft size={16} />
            Back to Search
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition-colors hover:text-indigo-300"
      >
        <ArrowLeft size={16} />
        <span>Back to Train Search</span>
      </Link>

      {/* Train Header Banner */}
      <div className="glass-panel rounded-2xl p-6 mb-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <TrainFront size={24} />
            </div>
            <div>
              <span className="font-mono text-xs font-bold text-indigo-400">
                Train #{train.trainNumber}
              </span>
              <h1 className="text-2xl font-extrabold text-white">{train.trainName}</h1>
              <p className="mt-1 text-xs text-slate-400">
                Runs on: {train.daysOfOperation?.join(', ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5 rounded-xl border border-slate-800 bg-slate-900/75 px-5 py-3">
            <div>
              <p className="font-mono tabular-nums text-lg font-bold text-white">
                {train.departureTime}
              </p>
              <p className="text-xs text-slate-300">{train.source}</p>
            </div>

            <div className="flex flex-col items-center">
              {duration && (
                <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-300">
                  <Clock size={11} />
                  {duration.label}
                </span>
              )}
              <ArrowRight size={17} className="text-indigo-400" />
            </div>

            <div className="text-right">
              <p className="font-mono tabular-nums text-lg font-bold text-white">
                {train.arrivalTime}
                {duration?.overnight ? ' (+1d)' : ''}
              </p>
              <p className="text-xs text-slate-300">{train.destination}</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleReviewBooking} className="grid gap-6 lg:grid-cols-3">
        {/* Left: Journey, Class & Passengers */}
        <div className="space-y-6 lg:col-span-2">
          {/* Date & Class Selection */}
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-white">1. Journey Date & Travel Class</h2>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Journey Date
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1 max-w-xs">
                  <Calendar
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-400"
                  />
                  <input
                    type="date"
                    min={getTodayDateInput()}
                    value={journeyDate}
                    onChange={(e) => setJourneyDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-4 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
                {selectedWeekday && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                      runsOnSelectedDate
                        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    }`}
                  >
                    {runsOnSelectedDate ? (
                      <>
                        <CheckCircle2 size={14} />
                        Operates on {selectedWeekday}
                      </>
                    ) : (
                      <>
                        <AlertCircle size={14} />
                        Does not operate on {selectedWeekday}
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Select Travel Class
              </label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {train.classes?.map((cls) => (
                  <SeatClassBadge
                    key={cls.classType}
                    seatClass={cls}
                    selected={selectedClass === cls.classType}
                    onClick={() => setSelectedClass(cls.classType)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Passengers Form */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-white">2. Passenger Details</h2>
                <p className="text-xs text-slate-400">
                  Add up to 6 passengers per reservation
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddPassenger}
                disabled={
                  passengers.length >= 6 ||
                  (activeClassObj && passengers.length >= activeClassObj.availableSeats)
                }
                className="flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-300 transition-colors hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <UserPlus size={14} />
                <span>Add Passenger</span>
              </button>
            </div>

            <div className="space-y-4">
              {passengers.map((passenger, index) => (
                <div
                  key={index}
                  className="animate-slide-up rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                      Passenger #{index + 1}
                    </span>
                    {passengers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePassenger(index)}
                        className="flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 size={13} />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-6">
                      <label className="mb-1 block text-xs text-slate-400">Full Name</label>
                      <input
                        type="text"
                        value={passenger.name}
                        onChange={(e) =>
                          handlePassengerChange(index, 'name', e.target.value)
                        }
                        placeholder="Enter passenger name"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                        required
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs text-slate-400">Age</label>
                      <input
                        type="number"
                        min="1"
                        max="120"
                        value={passenger.age}
                        onChange={(e) =>
                          handlePassengerChange(index, 'age', e.target.value)
                        }
                        placeholder="Age"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                        required
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs text-slate-400">Gender</label>
                      <select
                        value={passenger.gender}
                        onChange={(e) =>
                          handlePassengerChange(index, 'gender', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Fare Summary */}
        <div>
          <div className="glass-panel sticky top-24 rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-white">Fare Summary</h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Selected Class</span>
                <span className="font-semibold text-white">
                  {CLASS_LABELS[selectedClass] || selectedClass || '—'}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Base Fare / Seat</span>
                <span className="font-mono tabular-nums font-semibold text-white">
                  {activeClassObj ? formatCurrency(activeClassObj.fare) : '—'}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Passengers</span>
                <span className="font-mono tabular-nums font-semibold text-white">
                  &times; {passengers.length}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Available Seats</span>
                <span className="font-mono tabular-nums text-emerald-300">
                  {activeClassObj ? activeClassObj.availableSeats : 0}
                </span>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-200">Total Payable</span>
                <span className="font-mono tabular-nums text-2xl font-extrabold text-indigo-300">
                  {formatCurrency(totalFare)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={
                !activeClassObj ||
                activeClassObj.availableSeats < passengers.length ||
                !runsOnSelectedDate
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={16} />
              <span>Review & Book Ticket</span>
            </button>
          </div>
        </div>
      </form>

      {/* Review Booking Modal */}
      <BookingModal
        isOpen={Boolean(modalMode)}
        mode="confirm"
        train={train}
        journeyDate={journeyDate}
        classType={selectedClass}
        passengers={passengers}
        farePerSeat={activeClassObj?.fare || 0}
        totalFare={totalFare}
        submitting={submitting}
        onClose={() => setModalMode(null)}
        onConfirm={handleConfirmBooking}
      />
    </div>
  );
};

export default BookTicket;
