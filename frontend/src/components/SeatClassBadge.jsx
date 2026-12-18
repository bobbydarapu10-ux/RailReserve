import React from 'react';
import { formatCurrency } from '../utils/formatters';

const SeatClassBadge = ({
  seatClass,
  selected = false,
  onClick,
  disabled = false
}) => {
  const { classType, availableSeats, totalSeats, fare } = seatClass;

  const isSoldOut = availableSeats <= 0;
  const isLow = availableSeats > 0 && availableSeats <= 15;

  let statusStyles = 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300';
  let statusText = `AVL ${availableSeats}`;

  if (isSoldOut) {
    statusStyles = 'border-rose-500/25 bg-rose-500/10 text-rose-300';
    statusText = 'SOLD OUT';
  } else if (isLow) {
    statusStyles = 'border-amber-500/30 bg-amber-500/10 text-amber-300';
    statusText = `FEW ${availableSeats}`;
  }

  return (
    <button
      type="button"
      disabled={disabled || isSoldOut}
      onClick={() => onClick && onClick(seatClass)}
      className={`group flex flex-col items-start rounded-xl border p-3 text-left transition-all duration-200 ${
        selected
          ? 'border-indigo-400 bg-indigo-500/20 ring-2 ring-indigo-500/30 shadow-md shadow-indigo-950/50'
          : isSoldOut
            ? 'cursor-not-allowed border-slate-800 bg-slate-900/40 opacity-55'
            : 'border-slate-700/80 bg-slate-900/75 hover:-translate-y-0.5 hover:border-indigo-400/60 hover:bg-slate-800/80'
      }`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="text-sm font-bold text-white group-hover:text-indigo-200 transition-colors">
          {classType}
        </span>
        <span className="font-mono tabular-nums text-xs font-bold text-indigo-300">
          {formatCurrency(fare)}
        </span>
      </div>
      <div className="mt-2 flex w-full items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${statusStyles}`}
        >
          {statusText}
        </span>
        <span className="tabular-nums text-[11px] text-slate-500">/ {totalSeats}</span>
      </div>
    </button>
  );
};

export default SeatClassBadge;
