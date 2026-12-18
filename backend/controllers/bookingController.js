import Booking from '../models/Booking.js';
import Train from '../models/Train.js';
import generatePnr, { assignSeatNumber } from '../utils/generatePnr.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const parseJourneyDate = (dateInput) => {
  if (!dateInput) return null;

  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [year, month, day] = dateInput.trim().split('-').map(Number);
    const utcDate = new Date(Date.UTC(year, month - 1, day));
    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      return null;
    }
    return utcDate;
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

// @desc    Book a train ticket
// @route   POST /api/bookings
// @access  Private
export const createBooking = async (req, res, next) => {
  let decrementedTrainId = null;
  let decrementedClassType = null;
  let decrementedCount = 0;

  try {
    const trainId = req.body.trainId || req.body.train;
    const { journeyDate, classType, passengers } = req.body;

    if (!trainId || !journeyDate || !classType) {
      res.status(400);
      throw new Error('Train, journey date, and travel class are required');
    }

    if (!Array.isArray(passengers) || passengers.length === 0) {
      res.status(400);
      throw new Error('At least one passenger is required');
    }

    if (passengers.length > 6) {
      res.status(400);
      throw new Error('Maximum 6 passengers can be booked in a single reservation');
    }

    const normalizedDate = parseJourneyDate(journeyDate);
    if (!normalizedDate) {
      res.status(400);
      throw new Error('Invalid journey date format');
    }

    const now = new Date();
    const todayLocalAsUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    if (normalizedDate < todayLocalAsUtc) {
      res.status(400);
      throw new Error('Journey date cannot be in the past');
    }

    const train = await Train.findById(trainId);
    if (!train) {
      res.status(404);
      throw new Error('Selected train not found');
    }

    const journeyWeekday = WEEKDAYS[normalizedDate.getUTCDay()];
    if (!train.daysOfOperation.includes(journeyWeekday)) {
      res.status(400);
      throw new Error(
        `Train ${train.trainNumber} does not operate on ${journeyWeekday} (${train.daysOfOperation.join(', ')})`
      );
    }

    const targetClass = train.classes.find((c) => c.classType === classType);
    if (!targetClass) {
      res.status(400);
      throw new Error(`Travel class ${classType} is not available on this train`);
    }

    for (const p of passengers) {
      if (!p.name || !p.name.trim() || !p.age || !p.gender) {
        res.status(400);
        throw new Error('Each passenger must have a valid name, age, and gender');
      }
    }

    const passengerCount = passengers.length;

    // Atomically check seat availability and decrement seats to prevent overbooking
    const updatedTrain = await Train.findOneAndUpdate(
      {
        _id: trainId,
        classes: {
          $elemMatch: {
            classType,
            availableSeats: { $gte: passengerCount }
          }
        }
      },
      {
        $inc: { 'classes.$.availableSeats': -passengerCount }
      },
      { new: true }
    );

    if (!updatedTrain) {
      res.status(400);
      throw new Error(`Insufficient seats available in ${classType} class`);
    }

    decrementedTrainId = trainId;
    decrementedClassType = classType;
    decrementedCount = passengerCount;

    const updatedClass = updatedTrain.classes.find((c) => c.classType === classType);
    const availableBeforeBooking = updatedClass.availableSeats + passengerCount;

    const passengersWithSeats = passengers.map((p, index) => ({
      name: p.name.trim(),
      age: Number(p.age),
      gender: p.gender,
      seatNumber: assignSeatNumber(
        classType,
        updatedClass.totalSeats,
        availableBeforeBooking,
        index
      )
    }));

    const totalFare = updatedClass.fare * passengerCount;

    // Retry only if a rare 10-char PNR collision occurs
    let booking = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        booking = await Booking.create({
          pnr: generatePnr(),
          user: req.user._id,
          train: trainId,
          journeyDate: normalizedDate,
          classType,
          passengers: passengersWithSeats,
          totalFare,
          bookingStatus: 'Confirmed'
        });
        break;
      } catch (err) {
        if (err.code === 11000 && err.keyPattern?.pnr && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    const populatedBooking = await Booking.findById(booking._id)
      .populate('train', 'trainNumber trainName source destination departureTime arrivalTime daysOfOperation')
      .populate('user', 'name email');

    res.status(201).json({
      success: true,
      message: 'Ticket booked successfully',
      data: populatedBooking
    });
  } catch (error) {
    // Roll back seat decrement if booking creation failed after seats were reserved
    if (decrementedTrainId && decrementedClassType && decrementedCount > 0) {
      try {
        await Train.updateOne(
          { _id: decrementedTrainId, 'classes.classType': decrementedClassType },
          { $inc: { 'classes.$.availableSeats': decrementedCount } }
        );
      } catch (rollbackError) {
        console.error('Failed to roll back seat decrement:', rollbackError.message);
      }
    }
    next(error);
  }
};

// @desc    Get logged-in customer's booking history
// @route   GET /api/bookings/my-bookings
// @access  Private
export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('train', 'trainNumber trainName source destination departureTime arrivalTime daysOfOperation')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all bookings across all users (Admin only)
// @route   GET /api/bookings
// @access  Private/Admin
export const getAllBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({})
      .populate('user', 'name email role')
      .populate('train', 'trainNumber trainName source destination departureTime arrivalTime')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single booking by ID (owner or admin)
// @route   GET /api/bookings/:id
// @access  Private
export const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('train', 'trainNumber trainName source destination departureTime arrivalTime daysOfOperation')
      .populate('user', 'name email role');

    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    const isOwner = booking.user?._id?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      res.status(403);
      throw new Error('You are not authorized to view this booking');
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a booking and restore available seats
// @route   PUT /api/bookings/:id/cancel
// @access  Private
export const cancelBooking = async (req, res, next) => {
  try {
    const existingBooking = await Booking.findById(req.params.id);

    if (!existingBooking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    const isOwner = existingBooking.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      res.status(403);
      throw new Error('You are not authorized to cancel this booking');
    }

    // Atomically transition from Confirmed to Cancelled to prevent double seat restoration
    const cancelledBooking = await Booking.findOneAndUpdate(
      { _id: existingBooking._id, bookingStatus: 'Confirmed' },
      { bookingStatus: 'Cancelled' },
      { new: true }
    );

    if (!cancelledBooking) {
      res.status(400);
      throw new Error('This booking is already cancelled');
    }

    // Restore available seats on the corresponding train class without exceeding totalSeats
    const seatsToRestore = cancelledBooking.passengers.length;
    const trainDoc = await Train.findById(cancelledBooking.train);
    if (trainDoc) {
      const targetClass = trainDoc.classes.find(
        (c) => c.classType === cancelledBooking.classType
      );
      if (targetClass) {
        const safeNewAvailable = Math.min(
          targetClass.totalSeats,
          targetClass.availableSeats + seatsToRestore
        );
        const incrementBy = Math.max(0, safeNewAvailable - targetClass.availableSeats);
        if (incrementBy > 0) {
          await Train.updateOne(
            {
              _id: cancelledBooking.train,
              'classes.classType': cancelledBooking.classType
            },
            {
              $inc: { 'classes.$.availableSeats': incrementBy }
            }
          );
        }
      }
    }

    const populatedBooking = await Booking.findById(cancelledBooking._id)
      .populate('train', 'trainNumber trainName source destination departureTime arrivalTime')
      .populate('user', 'name email');

    res.json({
      success: true,
      message: 'Booking cancelled and seats restored successfully',
      data: populatedBooking
    });
  } catch (error) {
    next(error);
  }
};
