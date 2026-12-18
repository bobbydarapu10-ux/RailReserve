import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Search,
  Calendar,
  ArrowRight,
  TrainFront,
  XCircle,
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Download,
  QrCode
} from 'lucide-react';
import api from '../services/api';
import Loader from '../components/Loader';
import ConfirmDialog from '../components/ConfirmDialog';
import BookingModal from '../components/BookingModal';
import generateTicketPDF from '../utils/generateTicketPDF';
import { calculateDuration, formatCurrency, formatDate } from '../utils/formatters';

const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const handleDownloadTicket = async (booking) => {
    setDownloadingId(booking._id);
    setError('');
    try {
      await generateTicketPDF(booking);
    } catch {
      setError('Failed to generate PDF ticket. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  const fetchBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/bookings/my-bookings');
      setBookings(data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load booking history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const summary = useMemo(() => {
    const confirmed = bookings.filter((b) => b.bookingStatus === 'Confirmed').length;
    return {
      total: bookings.length,
      confirmed,
      cancelled: bookings.length - confirmed
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const matchesStatus =
        statusFilter === 'All' || b.bookingStatus === statusFilter;

      const term = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !term ||
        b.pnr?.toLowerCase().includes(term) ||
        b.train?.trainName?.toLowerCase().includes(term) ||
        b.train?.trainNumber?.toLowerCase().includes(term) ||
        b.train?.source?.toLowerCase().includes(term) ||
        b.train?.destination?.toLowerCase().includes(term);

      return matchesStatus && matchesSearch;
    });
  }, [bookings, statusFilter, searchTerm]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    setCancelling(true);
    setError('');
    try {
      const { data } = await api.put(`/bookings/${bookingToCancel._id}/cancel`);
      setBookings((prev) =>
        prev.map((item) =>
          item._id === bookingToCancel._id ? data.data : item
        )
      );
      setBookingToCancel(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel booking.');
      setBookingToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            View electronic reservation slips, PNR status, seat numbers, or cancel trips.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500"
        >
          <TrainFront size={16} />
          <span>Book New Ticket</span>
        </Link>
      </div>

      {/* Summary Bar */}
      {!loading && bookings.length > 0 && (
        <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-lg">
          <div className="glass-panel rounded-xl px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Trips
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-white">{summary.total}</p>
          </div>
          <div className="glass-panel rounded-xl px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Confirmed
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-emerald-300">
              {summary.confirmed}
            </p>
          </div>
          <div className="glass-panel rounded-xl px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
              Cancelled
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-rose-300">
              {summary.cancelled}
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {['All', 'Confirmed', 'Cancelled'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                  : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by PNR, train, or station..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Bookings List */}
      <div className="mt-6">
        {loading ? (
          <div className="py-16">
            <Loader size="lg" label="Loading your reservations..." />
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="glass-panel rounded-2xl p-12 text-center">
            <Ticket size={40} className="mx-auto text-slate-600" />
            <h3 className="mt-4 text-lg font-bold text-white">No bookings found</h3>
            <p className="mt-1 text-sm text-slate-400">
              {bookings.length === 0
                ? "You haven't booked any train tickets yet."
                : 'No bookings match your current filter.'}
            </p>
            {bookings.length === 0 && (
              <Link
                to="/"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Explore Trains
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => {
              const isConfirmed = booking.bookingStatus === 'Confirmed';
              const duration = booking.train
                ? calculateDuration(
                    booking.train.departureTime,
                    booking.train.arrivalTime
                  )
                : null;

              return (
                <article
                  key={booking._id}
                  className="glass-panel glass-card-hover animate-slide-up rounded-2xl p-5 sm:p-6"
                >
                  {/* Top Bar */}
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-4 md:flex-row md:items-center">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300 block">
                          PNR Code
                        </span>
                        <span className="font-mono text-sm font-extrabold tracking-widest text-white">
                          {booking.pnr}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-400">
                            #{booking.train?.trainNumber || 'N/A'}
                          </span>
                          <h3 className="text-lg font-bold text-white">
                            {booking.train?.trainName || 'Train Unavailable'}
                          </h3>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar size={13} className="text-indigo-400" />
                            {formatDate(booking.journeyDate)}
                          </span>
                          <span className="rounded bg-slate-800 px-2 py-0.5 font-semibold text-slate-200">
                            Class: {booking.classType}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                          isConfirmed
                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                            : 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {isConfirmed ? (
                          <CheckCircle2 size={13} />
                        ) : (
                          <XCircle size={13} />
                        )}
                        {booking.bookingStatus}
                      </span>

                      <div className="text-right">
                        <p className="text-[11px] text-slate-400">Total Fare</p>
                        <p className="font-mono tabular-nums text-lg font-extrabold text-white">
                          {formatCurrency(booking.totalFare)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Route, Passengers & Actions */}
                  <div className="mt-4 grid gap-4 lg:grid-cols-12 lg:items-center">
                    {booking.train && (
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 lg:col-span-4">
                        <div>
                          <p className="font-mono tabular-nums text-base font-bold text-white">
                            {booking.train.departureTime}
                          </p>
                          <p className="text-xs text-slate-400">{booking.train.source}</p>
                        </div>

                        <div className="flex flex-col items-center">
                          {duration && (
                            <span className="mb-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-300">
                              <Clock size={10} />
                              {duration.label}
                            </span>
                          )}
                          <ArrowRight size={15} className="text-indigo-400" />
                        </div>

                        <div className="text-right">
                          <p className="font-mono tabular-nums text-base font-bold text-white">
                            {booking.train.arrivalTime}
                          </p>
                          <p className="text-xs text-slate-400">
                            {booking.train.destination}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="lg:col-span-5">
                      <div className="flex flex-wrap gap-2">
                        {booking.passengers?.map((p, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs"
                          >
                            <span className="font-semibold text-white">{p.name}</span>
                            <span className="text-slate-400">
                              ({p.age}/{p.gender.charAt(0)})
                            </span>
                            <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono font-bold text-indigo-300">
                              {p.seatNumber}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-end gap-2 lg:col-span-3">
                      <button
                        type="button"
                        onClick={() => setSelectedTicket(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-indigo-500/40 hover:text-white"
                      >
                        <QrCode size={14} />
                        <span>QR & Slip</span>
                      </button>

                      <button
                        type="button"
                        disabled={downloadingId === booking._id}
                        onClick={() => handleDownloadTicket(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/15 px-3 py-2 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-500/25 disabled:opacity-50"
                      >
                        <Download size={14} />
                        <span>
                          {downloadingId === booking._id ? 'PDF...' : 'PDF'}
                        </span>
                      </button>

                      <Link
                        to={`/booking-confirmation/${booking._id}`}
                        state={{ booking }}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:text-white"
                      >
                        <FileText size={14} />
                        <span>Details</span>
                      </Link>

                      {isConfirmed && (
                        <button
                          type="button"
                          onClick={() => setBookingToCancel(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
                        >
                          <XCircle size={14} />
                          <span>Cancel</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* E-Ticket Details Modal */}
      <BookingModal
        isOpen={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        mode="ticket"
        booking={selectedTicket}
      />

      <ConfirmDialog
        isOpen={Boolean(bookingToCancel)}
        title="Cancel Train Ticket?"
        message={
          bookingToCancel
            ? `Are you sure you want to cancel booking PNR ${bookingToCancel.pnr} (${bookingToCancel.train?.trainName})? Reserved seats will be released immediately.`
            : ''
        }
        confirmText="Yes, Cancel Ticket"
        cancelText="Keep Ticket"
        loading={cancelling}
        onCancel={() => setBookingToCancel(null)}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
};

export default BookingHistory;
