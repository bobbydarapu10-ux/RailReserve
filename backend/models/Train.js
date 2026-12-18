import mongoose from 'mongoose';

export const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const VALID_CLASSES = ['Sleeper', '3A', '2A', '1A', 'CC', 'EC'];

const TrainClassSchema = new mongoose.Schema(
  {
    classType: {
      type: String,
      required: [true, 'Class type is required'],
      enum: {
        values: VALID_CLASSES,
        message: 'Class type must be one of Sleeper, 3A, 2A, 1A, CC, EC'
      }
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats is required'],
      min: [1, 'Total seats must be at least 1']
    },
    availableSeats: {
      type: Number,
      required: [true, 'Available seats is required'],
      min: [0, 'Available seats cannot be negative'],
      validate: {
        validator: function (val) {
          return val <= this.totalSeats;
        },
        message: 'Available seats cannot exceed total seats'
      }
    },
    fare: {
      type: Number,
      required: [true, 'Fare is required'],
      min: [1, 'Fare must be greater than 0']
    }
  },
  { _id: false }
);

const TrainSchema = new mongoose.Schema(
  {
    trainNumber: {
      type: String,
      required: [true, 'Train number is required'],
      unique: true,
      trim: true,
      uppercase: true
    },
    trainName: {
      type: String,
      required: [true, 'Train name is required'],
      trim: true
    },
    source: {
      type: String,
      required: [true, 'Source station is required'],
      trim: true
    },
    destination: {
      type: String,
      required: [true, 'Destination station is required'],
      trim: true
    },
    departureTime: {
      type: String,
      required: [true, 'Departure time is required'],
      trim: true
    },
    arrivalTime: {
      type: String,
      required: [true, 'Arrival time is required'],
      trim: true
    },
    daysOfOperation: {
      type: [String],
      required: [true, 'Days of operation are required'],
      enum: {
        values: VALID_DAYS,
        message: 'Days of operation must be valid weekday abbreviations (Mon-Sun)'
      },
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one operating day is required'
      }
    },
    classes: {
      type: [TrainClassSchema],
      required: [true, 'At least one travel class is required'],
      validate: [
        {
          validator: (arr) => Array.isArray(arr) && arr.length > 0,
          message: 'Train must have at least one travel class'
        },
        {
          validator: (arr) => {
            const types = arr.map((c) => c.classType);
            return new Set(types).size === types.length;
          },
          message: 'Duplicate travel classes are not allowed on the same train'
        }
      ]
    }
  },
  {
    timestamps: true
  }
);

TrainSchema.index({ source: 1, destination: 1 });

export default mongoose.model('Train', TrainSchema);
