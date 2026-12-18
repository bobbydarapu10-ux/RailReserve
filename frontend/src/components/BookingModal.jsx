import React, { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  TrainFront,
  Calendar,
  Users,
  CreditCard,
  Clock,
  Printer,
  ArrowRight,
  Download
} from 'lucide-react';
import TicketQRCode from './TicketQRCode';
import generateTicketPDF from '../utils/generateTicketPDF';
import { calculateDuration, formatCurrency, formatDate } from '../utils/formatters';

const BookingModal = ({
  isOpen,
  onClose,
  mode = 'confirm', // 'confirm' | 'receipt' | 'preview' | 'ticket'
  train,
  journeyDate,
  classType,
  passengers = [],
  farePerSeat = 0,
  totalFare = 0,
  booking = null,
  submitting = false,
  onConfirm,
  onProceedToBook
}) => {
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose, submitting]);

  if (!isOpen) return null;

  const displayTrain = booking?.train || train;
  const displayDate = booking?.journeyDate || journeyDate;
  const displayClass = booking?.classType || classType;
  const displayPassengers = booking?.passengers || passengers;
  const displayTotalFare = booking?.totalFare ?? totalFare;
  const duration = displayTrain
    ? calculateDuration(displayTrain.departureTime, displayTrain.arrivalTime)
    : null;

  const isTicketView = mode === 'receipt' || mode === 'ticket';
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!booking) return;
    setDownloadingPdf(true);
    try {
      await generateTicketPDF(booking);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel animate-scale-in flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            {isTicketView ? (
              <CheckCircle2 className="text-emerald-400" size={22} />
            ) : (
              <TrainFront className="text-indigo-400" size={22} />
            )}
            <h3 className="text-lg font-bold text-white">
              {mode === 'receipt'
                ? 'Reservation Confirmed!'
                : mode === 'ticket'
                  ? 'Electronic Reservation Slip'
                  : mode === 'preview'
                    ? 'Train Schedule & Fares'
                    : 'Review & Confirm Booking'}
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50 print:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {isTicketView && booking?.pnr && (
            <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 sm:flex-row">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  PNR Number
                </p>
                <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-widest text-white">
                  {booking.pnr}
                </p>
                <span
                  className={`mt-2 inline-block rounded-full border px-3 py-1 text-xs font-bold ${
                    booking.bookingStatus === 'Cancelled'
                      ? 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                      : 'border-emerald-500/30 bg-emerald-500/20 text-emerald-200'
                  }`}
                >
                  {booking.bookingStatus || 'Confirmed'}
                </span>
              </div>

              <TicketQRCode
                booking={booking}
                size={112}
                label="Scan QR for booking info"
              />
            </div>
          )}

          {displayTrain && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-indigo-400">
                    #{displayTrain.trainNumber}
                  </span>
                  <h4 className="text-base font-bold text-white">{displayTrain.trainName}</h4>
                </div>
                {displayClass && (
                  <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-300">
                    Class: {displayClass}
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-800 pt-3 text-sm">
                <div>
                  <p className="text-xs text-slate-400">Departure</p>
                  <p className="font-mono font-bold text-white">{displayTrain.departureTime}</p>
                  <p className="text-xs text-slate-300">{displayTrain.source}</p>
                </div>

                <div className="flex flex-col items-center text-center">
                  {duration && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-indigo-300">
                      <Clock size={11} />
                      {duration.label}
                    </span>
                  )}
                  <ArrowRight size={15} className="mt-1 text-indigo-400" />
                </div>

                <div className="text-right">
                  <p className="text-xs text-slate-400">Arrival</p>
                  <p className="font-mono font-bold text-white">
                    {displayTrain.arrivalTime}
                    {duration?.overnight ? ' (+1d)' : ''}
                  </p>
                  <p className="text-xs text-slate-300">{displayTrain.destination}</p>
                </div>
              </div>

              {displayDate && (
                <div className="mt-3 flex items-center gap-2 border-t border-slate-800 pt-3 text-xs text-slate-300">
                  <Calendar size={14} className="text-indigo-400" />
                  <span>Journey Date: {formatDate(displayDate)}</span>
                </div>
              )}
            </div>
          )}

          {mode === 'preview' && displayTrain?.classes && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Class Availability & Fares
              </p>
              <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/60">
                {displayTrain.classes.map((cls) => (
                  <div
                    key={cls.classType}
                    className="flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <div>
                      <span className="font-bold text-white">{cls.classType}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        ({cls.availableSeats} of {cls.totalSeats} seats available)
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-indigo-300">
                      {formatCurrency(cls.fare)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode !== 'preview' && displayPassengers.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Users size={14} />
                <span>Passengers ({displayPassengers.length})</span>
              </div>
              <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/60">
                {displayPassengers.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-4 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-white">{p.name}</p>
                      <p className="text-xs text-slate-400">
                        Age {p.age} &bull; {p.gender}
                      </p>
                    </div>
                    {p.seatNumber ? (
                      <span className="rounded-md bg-indigo-500/15 px-2.5 py-1 font-mono text-xs font-bold text-indigo-300 border border-indigo-500/30">
                        Seat {p.seatNumber}
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-slate-400">
                        {formatCurrency(farePerSeat)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode !== 'preview' && (
            <div className="flex items-center justify-between rounded-xl border border-indigo-500/25 bg-indigo-500/10 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <CreditCard size={16} className="text-indigo-400" />
                <span>Total Fare</span>
              </div>
              <span className="font-mono text-xl font-extrabold text-white">
                {formatCurrency(displayTotalFare)}
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-slate-800 bg-slate-900/70 px-6 py-4 print:hidden">
          {mode === 'confirm' && (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
              >
                Edit Details
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={onConfirm}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50"
              >
                {submitting ? 'Confirming Booking...' : 'Confirm & Book Ticket'}
              </button>
            </>
          )}

          {mode === 'receipt' && (
            <>
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50"
              >
                <Download size={15} />
                <span>{downloadingPdf ? 'Generating...' : 'Download PDF'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                <Printer size={15} />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={onConfirm || onClose}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                View My Bookings
              </button>
            </>
          )}

          {mode === 'ticket' && (
            <>
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50"
              >
                <Download size={15} />
                <span>{downloadingPdf ? 'Generating...' : 'Download PDF'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                <Printer size={15} />
                <span>Print Ticket</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                Close
              </button>
            </>
          )}

          {mode === 'preview' && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
              {onProceedToBook && (
                <button
                  type="button"
                  onClick={onProceedToBook}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  Proceed to Book
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
