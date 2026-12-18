export const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const CLASS_TYPES = ['Sleeper', '3A', '2A', '1A', 'CC', 'EC'];

export const CLASS_LABELS = {
  Sleeper: 'Sleeper (SL)',
  '3A': 'AC 3 Tier (3A)',
  '2A': 'AC 2 Tier (2A)',
  '1A': 'First AC (1A)',
  CC: 'Chair Car (CC)',
  EC: 'Exec. Chair (EC)'
};

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount || 0);
};

export const formatDate = (dateInput) => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
};

export const formatShortDate = (dateInput) => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC'
  });
};

export const getTodayDateInput = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getWeekdayFromDateInput = (dateStr) => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][utc.getUTCDay()];
};

const parseTimeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const trimmed = timeStr.trim().toUpperCase();
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (match12) {
    let hours = Number(match12[1]);
    const mins = Number(match12[2]);
    const period = match12[3];
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + mins;
  }

  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = Number(match24[1]);
    const mins = Number(match24[2]);
    if (hours >= 0 && hours < 24 && mins >= 0 && mins < 60) {
      return hours * 60 + mins;
    }
  }
  return null;
};

/**
 * Computes journey duration between departureTime and arrivalTime.
 * Automatically wraps across midnight when arrivalTime is earlier than departureTime.
 */
export const calculateDuration = (departureTime, arrivalTime) => {
  const depMins = parseTimeToMinutes(departureTime);
  const arrMins = parseTimeToMinutes(arrivalTime);
  if (depMins === null || arrMins === null) {
    return { label: 'Direct', minutes: 0, overnight: false };
  }

  let diff = arrMins - depMins;
  let overnight = false;
  if (diff <= 0) {
    diff += 24 * 60;
    overnight = true;
  }

  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  const label = mins > 0 ? `${hours}h ${String(mins).padStart(2, '0')}m` : `${hours}h`;
  return { label, minutes: diff, overnight };
};

export const getTrainMinFare = (train) => {
  if (!train?.classes?.length) return 0;
  return Math.min(...train.classes.map((c) => Number(c.fare) || 0));
};

export const getTrainTotalAvailableSeats = (train) => {
  if (!train?.classes?.length) return 0;
  return train.classes.reduce((sum, c) => sum + (Number(c.availableSeats) || 0), 0);
};
