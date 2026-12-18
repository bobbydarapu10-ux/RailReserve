import React from 'react';
import { Link } from 'react-router-dom';
import { TrainFront, ShieldCheck, Clock, Headphones } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Footer = () => {
  const { user } = useAuth();

  return (
    <footer className="mt-auto border-t border-slate-800/80 bg-slate-950/90 print:hidden">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                <TrainFront size={19} />
              </div>
              <span className="text-lg font-bold text-white">
                Rail<span className="text-indigo-400">Reserve</span>
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Modern railway seat reservation, live availability tracking, and instant PNR e-ticketing built on the MERN stack.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Quick Navigation
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/" className="hover:text-indigo-400 transition-colors">
                  Search Trains & Schedules
                </Link>
              </li>
              {user ? (
                <>
                  <li>
                    <Link to="/dashboard" className="hover:text-indigo-400 transition-colors">
                      Passenger Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link to="/my-bookings" className="hover:text-indigo-400 transition-colors">
                      My Booking History
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile" className="hover:text-indigo-400 transition-colors">
                      User Profile
                    </Link>
                  </li>
                </>
              ) : (
                <li>
                  <Link to="/login" className="hover:text-indigo-400 transition-colors">
                    Customer & Admin Login
                  </Link>
                </li>
              )}
              {user?.role === 'admin' && (
                <li>
                  <Link to="/admin" className="hover:text-indigo-400 transition-colors">
                    Admin Control Console
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-2.5 text-sm text-slate-400">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Service Guarantees
            </h4>
            <p className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
              Instant 10-character PNR generation
            </p>
            <p className="flex items-center gap-2">
              <Clock size={15} className="text-sky-400 shrink-0" />
              Real-time atomic seat inventory updates
            </p>
            <p className="flex items-center gap-2">
              <Headphones size={15} className="text-indigo-400 shrink-0" />
              One-click cancellation & seat restoration
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} RailReserve Systems. All rights reserved.</p>
          <p>Powered by MongoDB, Express, React & Node.js</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
