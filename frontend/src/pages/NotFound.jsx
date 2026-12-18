import React from 'react';
import { Link } from 'react-router-dom';
import { TrainFront, ArrowLeft } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="glass-panel max-w-md rounded-2xl p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
          <TrainFront size={28} />
        </div>
        <h1 className="mt-4 font-mono text-5xl font-extrabold text-white">404</h1>
        <p className="mt-2 text-lg font-bold text-slate-200">Platform Not Found</p>
        <p className="mt-1.5 text-sm text-slate-400">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <ArrowLeft size={16} />
          <span>Return to Home</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
