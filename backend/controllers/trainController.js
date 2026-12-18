import Train, { VALID_DAYS } from '../models/Train.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getWeekdayFromDate = (dateInput) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [year, month, day] = dateInput.split('-').map(Number);
    const utcDate = new Date(Date.UTC(year, month - 1, day));
    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      return null;
    }
    return WEEKDAYS[utcDate.getUTCDay()];
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return WEEKDAYS[parsed.getUTCDay()];
};

// @desc    List all trains with optional source, destination, date filters
// @route   GET /api/trains
// @access  Public
export const getTrains = async (req, res, next) => {
  try {
    const { source, destination, date } = req.query;
    const filter = {};

    if (source && source.trim()) {
      filter.source = { $regex: escapeRegex(source.trim()), $options: 'i' };
    }

    if (destination && destination.trim()) {
      filter.destination = { $regex: escapeRegex(destination.trim()), $options: 'i' };
    }

    if (date && date.trim()) {
      const dayName = getWeekdayFromDate(date.trim());
      if (!dayName || !VALID_DAYS.includes(dayName)) {
        res.status(400);
        throw new Error('Invalid date format. Please use YYYY-MM-DD');
      }
      filter.daysOfOperation = dayName;
    }

    const trains = await Train.find(filter).sort({ trainNumber: 1 });

    res.json({
      success: true,
      count: trains.length,
      data: trains
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single train details
// @route   GET /api/trains/:id
// @access  Public
export const getTrainById = async (req, res, next) => {
  try {
    const train = await Train.findById(req.params.id);

    if (!train) {
      res.status(404);
      throw new Error('Train not found');
    }

    res.json({
      success: true,
      data: train
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new train
// @route   POST /api/trains
// @access  Private/Admin
export const createTrain = async (req, res, next) => {
  try {
    const {
      trainNumber,
      trainName,
      source,
      destination,
      departureTime,
      arrivalTime,
      daysOfOperation,
      classes
    } = req.body;

    if (!Array.isArray(classes) || classes.length === 0) {
      res.status(400);
      throw new Error('At least one travel class must be configured');
    }

    const normalizedClasses = classes.map((cls) => ({
      classType: cls.classType,
      totalSeats: Number(cls.totalSeats),
      availableSeats:
        cls.availableSeats !== undefined && cls.availableSeats !== ''
          ? Number(cls.availableSeats)
          : Number(cls.totalSeats),
      fare: Number(cls.fare)
    }));

    const train = await Train.create({
      trainNumber,
      trainName,
      source,
      destination,
      departureTime,
      arrivalTime,
      daysOfOperation,
      classes: normalizedClasses
    });

    res.status(201).json({
      success: true,
      message: 'Train created successfully',
      data: train
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update train details and seat availability
// @route   PUT /api/trains/:id
// @access  Private/Admin
export const updateTrain = async (req, res, next) => {
  try {
    const train = await Train.findById(req.params.id);

    if (!train) {
      res.status(404);
      throw new Error('Train not found');
    }

    const {
      trainNumber,
      trainName,
      source,
      destination,
      departureTime,
      arrivalTime,
      daysOfOperation,
      classes
    } = req.body;

    if (trainNumber !== undefined) train.trainNumber = trainNumber;
    if (trainName !== undefined) train.trainName = trainName;
    if (source !== undefined) train.source = source;
    if (destination !== undefined) train.destination = destination;
    if (departureTime !== undefined) train.departureTime = departureTime;
    if (arrivalTime !== undefined) train.arrivalTime = arrivalTime;
    if (daysOfOperation !== undefined) train.daysOfOperation = daysOfOperation;

    if (classes !== undefined) {
      if (!Array.isArray(classes) || classes.length === 0) {
        res.status(400);
        throw new Error('At least one travel class must be configured');
      }
      train.classes = classes.map((cls) => ({
        classType: cls.classType,
        totalSeats: Number(cls.totalSeats),
        availableSeats:
          cls.availableSeats !== undefined && cls.availableSeats !== ''
            ? Number(cls.availableSeats)
            : Number(cls.totalSeats),
        fare: Number(cls.fare)
      }));
    }

    const updatedTrain = await train.save();

    res.json({
      success: true,
      message: 'Train updated successfully',
      data: updatedTrain
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a train
// @route   DELETE /api/trains/:id
// @access  Private/Admin
export const deleteTrain = async (req, res, next) => {
  try {
    const train = await Train.findByIdAndDelete(req.params.id);

    if (!train) {
      res.status(404);
      throw new Error('Train not found');
    }

    res.json({
      success: true,
      message: `Train ${train.trainNumber} (${train.trainName}) deleted successfully`
    });
  } catch (error) {
    next(error);
  }
};
