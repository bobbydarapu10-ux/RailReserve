import mongoose from 'mongoose';
import generatePnr from '../utils/generatePnr.js';

const PassengerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Passenger name is required'],
      trim: true
    },
    age: {
      type: Number,
      required: [true, 'Passenger age is required'],
      min: [1, 'Age must be at least 1'],
      max: [120, 'Age cannot exceed 120']
    },
    gender: {
      type: String,
      required: [true, 'Passenger gender is required'],
      enum: {
        values: ['Male', 'Female', 'Other'],
        message: 'Gender must be Male, Female, or Other'
      }
    },
    seatNumber: {
      type: String,
      required: [true, 'Seat number is required'],
      trim: true
    }
  },
  { _id: false }
);

const BookingSchema = new mongoose.Schema(
  {
    pnr: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      minlength: 10,
      maxlength: 10
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required']
    },
    train: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
      required: [true, 'Train reference is required']
    },
    journeyDate: {
      type: Date,
      required: [true, 'Journey date is required']
    },
    classType: {
      type: String,
      required: [true, 'Travel class is required'],
      trim: true
    },
    passengers: {
      type: [PassengerSchema],
      required: [true, 'Passengers list is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 6,
        message: 'Bookings must have between 1 and 6 passengers'
      }
    },
    totalFare: {
      type: Number,
      required: [true, 'Total fare is required'],
      min: [0, 'Total fare cannot be negative']
    },
    bookingStatus: {
      type: String,
      enum: ['Confirmed', 'Cancelled'],
      default: 'Confirmed'
    }
  },
  {
    timestamps: true
  }
);

BookingSchema.pre('validate', function (next) {
  if (!this.pnr) {
    this.pnr = generatePnr();
  }
  next();
});

BookingSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Booking', BookingSchema);
