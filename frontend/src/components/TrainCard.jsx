import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock, TrainFront, Armchair } from 'lucide-react';
import SeatClassBadge from './SeatClassBadge';
import {
  ALL_DAYS,
  calculateDuration,
  formatCurrency,
  getTrainMinFare,
  getTrainTotalAvailableSeats
} from '../utils/formatters';

const TrainCard = ({ train, selectedDate, onQuickPreview }) => {
  const navigate = useNavigate();

  const handleBook = (classType = '') => {
    const params = new URLSearchParams();
    if (selectedDate) params.set('date', selectedDate);
    if (classType) params.set('class', classType);
    const query = params.toString();
    navigate(`/book/${train._id}${query ? `?${query}` : ''}`);
  };

  const totalAvailable = getTrainTotalAvailableSeats(train);
  const minFare = getTrainMinFare(train);
  const duration = calculateDuration(train.departureTime, train.arrivalTime);
  const hasAnySeats = totalAvailable > 0;

  return (
    <article className="glass-panel glass-card-hover animate-slide-up rounded-2xl p-5 sm:p-6">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-slate-800/80 pb-5 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-sky-500/15 border border-indigo-500/30 text-indigo-400">
            <TrainFront size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-800/90 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-300 border border-slate-700">
                #{train.trainNumber}
              </span>
              <h3 className="text-lg font-bold text-white">{train.trainName}</h3>
            </div>

            {/* Days of operation */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1">
              <CalendarDays size={13} className="text-slate-400 mr-1" />
              {ALL_DAYS.map((day) => {
                const runs = train.daysOfOperation?.includes(day);
                return (
                  <span
                    key={day}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                      runs
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                        : 'bg-slate-900/60 text-slate-600'
                    }`}
                  >
                    {day}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Route, Departure, Duration, Arrival */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/90 bg-slate-900/75 px-4 py-3 sm:px-5">
          <div>
            <p className="font-mono tabular-nums text-lg font-bold text-white">
              {train.departureTime}
            </p>
            <p className="text-xs font-medium text-slate-300">{train.source}</p>
          </div>

          <div className="flex flex-col items-center px-2">
            <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-300 border border-indigo-500/20">
              <Clock size={11} />
              {duration.label}
            </span>
            <div className="flex items-center gap-1 text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
              <span className="h-[1px] w-12 sm:w-16 bg-gradient-to-r from-indigo-500/60 to-sky-500/60" />
              <ArrowRight size={13} className="text-sky-400" />
            </div>
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5">
              <p className="font-mono tabular-nums text-lg font-bold text-white">
                {train.arrivalTime}
              </p>
              {duration.overnight && (
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/25">
                  +1d
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-slate-300">{train.destination}</p>
          </div>
        </div>
      </div>

      {/* Quick Summary Strip + Classes & Actions */}
      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-slate-300">
              Starting from{' '}
              <strong className="font-mono text-indigo-300">
                {formatCurrency(minFare)}
              </strong>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium ${
                hasAnySeats
                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/25 bg-rose-500/10 text-rose-300'
              }`}
            >
              <Armchair size={13} />
              <span className="tabular-nums">{totalAvailable} seats available</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {train.classes?.map((cls) => (
              <SeatClassBadge
                key={cls.classType}
                seatClass={cls}
                onClick={() => handleBook(cls.classType)}
              />
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {onQuickPreview && (
            <button
              type="button"
              onClick={() => onQuickPreview(train)}
              className="rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
            >
              Schedule & Fares
            </button>
          )}
          <button
            type="button"
            disabled={!hasAnySeats}
            onClick={() => handleBook()}
            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>{hasAnySeats ? 'Book Ticket' : 'Sold Out'}</span>
            {hasAnySeats && <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    </article>
  );
};

export default TrainCard;
