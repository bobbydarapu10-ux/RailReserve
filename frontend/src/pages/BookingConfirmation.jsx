import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  TrainFront,
  Calendar,
  Clock,
  ArrowRight,
  Download,
  Printer,
  Ticket,
  Users,
  CreditCard,
  AlertCircle,
  ArrowLeft
} from 'lucide-react';
import api from '../services/api';
import Loader from '../components/Loader';
import TicketQRCode from '../components/TicketQRCode';
import generateTicketPDF from '../utils/generateTicketPDF';
import { calculateDuration, formatCurrency, formatDate } from '../utils/formatters';

const BookingConfirmation = () => {
  const { id } = useParams();
  const location = useLocation();
  const initialBooking = location.state?.booking || null;

  const [booking, setBooking] = useState(initialBooking);
  const [loading, setLoading] = useState(!initialBooking);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchBooking = async () => {
      if (!id) return;
      try {
        const { data } = await api.get(`/bookings/${id}`);
        setBooking(data.data);
      } catch (err) {
        if (!initialBooking) {
          setError(err.response?.data?.message || 'Unable to load booking confirmation.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [id, initialBooking]);

  const handleDownloadPdf = async () => {
    if (!booking) return;
    setDownloading(true);
    try {
      await generateTicketPDF(booking);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader size="lg" label="Loading your e-ticket..." />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="glass-panel rounded-2xl p-8">
          <AlertCircle size={40} className="mx-auto text-rose-400" />
          <h2 className="mt-3 text-xl font-bold text-white">Booking Not Found</h2>
          <p className="mt-1.5 text-sm text-slate-400">
            {error || 'We could not locate this reservation.'}
          </p>
          <Link
            to="/my-bookings"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <ArrowLeft size={16} />
            <span>Go to My Bookings</span>
          </Link>
        </div>
      </div>
    );
  }

  const isConfirmed = booking.bookingStatus === 'Confirmed';
  const duration = booking.train
    ? calculateDuration(booking.train.departureTime, booking.train.arrivalTime)
    : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to="/my-bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-indigo-300"
        >
          <ArrowLeft size={16} />
          <span>Back to My Bookings</span>
        </Link>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50"
          >
            <Download size={16} />
            <span>{downloading ? 'Generating PDF...' : 'Download PDF Ticket'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Printer size={16} />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Confirmation Ticket Card */}
      <div className="glass-panel overflow-hidden rounded-3xl border border-slate-700/80 shadow-2xl">
        {/* Status Banner */}
        <div
          className={`border-b px-6 py-5 sm:px-8 ${
            isConfirmed
              ? 'border-emerald-500/25 bg-gradient-to-r from-emerald-500/15 via-slate-900/70 to-indigo-500/10'
              : 'border-rose-500/25 bg-gradient-to-r from-rose-500/15 via-slate-900/70 to-slate-900'
          }`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                  isConfirmed
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                {isConfirmed ? <CheckCircle2 size={28} /> : <XCircle size={28} />}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Electronic Reservation Slip
                </p>
                <h1 className="text-2xl font-extrabold text-white">
                  {isConfirmed ? 'Booking Confirmed!' : 'Booking Cancelled'}
                </h1>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-700 bg-slate-950/75 px-4 py-2.5 text-left sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                PNR Number
              </p>
              <p className="font-mono text-2xl font-extrabold tracking-widest text-white">
                {booking.pnr}
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-6 p-6 sm:p-8">
          {/* Train Info + Scannable QR */}
          <div className="grid gap-6 md:grid-cols-12 md:items-center">
            <div className="space-y-4 md:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <TrainFront size={20} className="text-indigo-400" />
                  <span className="font-mono text-xs font-bold text-indigo-300">
                    #{booking.train?.trainNumber || 'N/A'}
                  </span>
                  <h2 className="text-xl font-bold text-white">
                    {booking.train?.trainName || 'Express Train'}
                  </h2>
                </div>
                <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-300">
                  Class: {booking.classType}
                </span>
              </div>

              {booking.train && (
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
                  <div>
                    <p className="text-xs text-slate-400">Departure</p>
                    <p className="font-mono tabular-nums text-xl font-bold text-white">
                      {booking.train.departureTime}
                    </p>
                    <p className="text-xs font-medium text-slate-300">
                      {booking.train.source}
                    </p>
                  </div>

                  <div className="flex flex-col items-center">
                    {duration && (
                      <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
                        <Clock size={11} />
                        {duration.label}
                      </span>
                    )}
                    <ArrowRight size={17} className="text-indigo-400" />
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-400">Arrival</p>
                    <p className="font-mono tabular-nums text-xl font-bold text-white">
                      {booking.train.arrivalTime}
                      {duration?.overnight ? ' (+1d)' : ''}
                    </p>
                    <p className="text-xs font-medium text-slate-300">
                      {booking.train.destination}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5">
                  <Calendar size={14} className="text-indigo-400" />
                  Journey Date: <strong>{formatDate(booking.journeyDate)}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5">
                  <CreditCard size={14} className="text-emerald-400" />
                  Total Paid:{' '}
                  <strong className="font-mono">{formatCurrency(booking.totalFare)}</strong>
                </span>
              </div>
            </div>

            <div className="flex justify-center md:col-span-4 md:justify-end">
              <TicketQRCode
                booking={booking}
                size={140}
                label="Scan for PNR & Passenger Info"
              />
            </div>
          </div>

          {/* Passengers Table */}
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Users size={14} />
              <span>Passenger Roster ({booking.passengers?.length || 0})</span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900/90 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Passenger Name</th>
                    <th className="px-4 py-3">Age</th>
                    <th className="px-4 py-3">Gender</th>
                    <th className="px-4 py-3 text-right">Seat / Berth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {booking.passengers?.map((p, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">{p.name}</td>
                      <td className="px-4 py-3 text-slate-300">{p.age}</td>
                      <td className="px-4 py-3 text-slate-300">{p.gender}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="rounded-md border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-1 font-mono text-xs font-bold text-indigo-300">
                          {p.seatNumber}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5 print:hidden">
            <p className="text-xs text-slate-400">
              Please carry a valid government-issued photo ID during your journey.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/my-bookings"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                <Ticket size={14} />
                <span>My Bookings</span>
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <TrainFront size={14} />
                <span>Book Another Train</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingConfirmation;
