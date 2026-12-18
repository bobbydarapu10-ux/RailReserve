import crypto from 'crypto';

const PNR_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a 10-character alphanumeric PNR code (excluding ambiguous 0/O/1/I).
 */
export const generatePnr = () => {
  const bytes = crypto.randomBytes(10);
  let pnr = '';
  for (let i = 0; i < 10; i++) {
    pnr += PNR_CHARS[bytes[i] % PNR_CHARS.length];
  }
  return pnr;
};

/**
 * Coach prefixes mapped by travel class for realistic seat assignment.
 */
const COACH_PREFIX = {
  Sleeper: 'S',
  '3A': 'B',
  '2A': 'A',
  '1A': 'H',
  CC: 'C',
  EC: 'E'
};

/**
 * Assigns deterministic seat numbers based on class and remaining seat count.
 */
export const assignSeatNumber = (classType, totalSeats, availableBeforeBooking, passengerIndex) => {
  const prefix = COACH_PREFIX[classType] || 'C';
  const occupiedBefore = Math.max(0, totalSeats - availableBeforeBooking);
  const overallSeat = occupiedBefore + passengerIndex + 1;
  const seatsPerCoach = 72;
  const coachNumber = Math.floor((overallSeat - 1) / seatsPerCoach) + 1;
  const berthNumber = ((overallSeat - 1) % seatsPerCoach) + 1;
  return `${prefix}${coachNumber}-${String(berthNumber).padStart(2, '0')}`;
};

export default generatePnr;
