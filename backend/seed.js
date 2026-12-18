import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Train from './models/Train.js';
import Booking from './models/Booking.js';

dotenv.config();

const seedTrains = [
  {
    trainNumber: '12951',
    trainName: 'Mumbai Rajdhani Express',
    source: 'Mumbai Central',
    destination: 'New Delhi',
    departureTime: '17:00',
    arrivalTime: '08:32',
    daysOfOperation: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    classes: [
      { classType: '3A', totalSeats: 144, availableSeats: 96, fare: 2150 },
      { classType: '2A', totalSeats: 96, availableSeats: 48, fare: 3120 },
      { classType: '1A', totalSeats: 24, availableSeats: 10, fare: 5180 }
    ]
  },
  {
    trainNumber: '12301',
    trainName: 'Howrah Rajdhani Express',
    source: 'Howrah',
    destination: 'New Delhi',
    departureTime: '16:50',
    arrivalTime: '10:05',
    daysOfOperation: ['Mon', 'Tue', 'Wed', 'Thu', 'Sat', 'Sun'],
    classes: [
      { classType: '3A', totalSeats: 144, availableSeats: 112, fare: 2290 },
      { classType: '2A', totalSeats: 96, availableSeats: 60, fare: 3340 },
      { classType: '1A', totalSeats: 24, availableSeats: 14, fare: 5450 }
    ]
  },
  {
    trainNumber: '12627',
    trainName: 'Karnataka Express',
    source: 'Bengaluru',
    destination: 'New Delhi',
    departureTime: '19:20',
    arrivalTime: '09:00',
    daysOfOperation: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    classes: [
      { classType: 'Sleeper', totalSeats: 288, availableSeats: 185, fare: 890 },
      { classType: '3A', totalSeats: 144, availableSeats: 74, fare: 2210 },
      { classType: '2A', totalSeats: 72, availableSeats: 32, fare: 3190 },
      { classType: '1A', totalSeats: 18, availableSeats: 6, fare: 5320 }
    ]
  },
  {
    trainNumber: '12002',
    trainName: 'Bhopal Shatabdi Express',
    source: 'New Delhi',
    destination: 'Bhopal',
    departureTime: '06:00',
    arrivalTime: '14:25',
    daysOfOperation: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    classes: [
      { classType: 'CC', totalSeats: 240, availableSeats: 142, fare: 1480 },
      { classType: 'EC', totalSeats: 56, availableSeats: 22, fare: 2680 }
    ]
  },
  {
    trainNumber: '12124',
    trainName: 'Deccan Queen Express',
    source: 'Pune',
    destination: 'Mumbai CSMT',
    departureTime: '07:15',
    arrivalTime: '10:25',
    daysOfOperation: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    classes: [
      { classType: 'Sleeper', totalSeats: 180, availableSeats: 118, fare: 320 },
      { classType: 'CC', totalSeats: 160, availableSeats: 64, fare: 640 },
      { classType: '2A', totalSeats: 48, availableSeats: 19, fare: 1120 }
    ]
  },
  {
    trainNumber: '12622',
    trainName: 'Tamil Nadu Express',
    source: 'New Delhi',
    destination: 'Chennai Central',
    departureTime: '21:05',
    arrivalTime: '06:35',
    daysOfOperation: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    classes: [
      { classType: 'Sleeper', totalSeats: 288, availableSeats: 204, fare: 845 },
      { classType: '3A', totalSeats: 144, availableSeats: 88, fare: 2140 },
      { classType: '2A', totalSeats: 72, availableSeats: 38, fare: 3080 },
      { classType: '1A', totalSeats: 18, availableSeats: 8, fare: 5190 }
    ]
  },
  {
    trainNumber: '12903',
    trainName: 'Golden Temple Mail',
    source: 'Mumbai Central',
    destination: 'Amritsar',
    departureTime: '18:45',
    arrivalTime: '23:40',
    daysOfOperation: ['Mon', 'Wed', 'Thu', 'Fri', 'Sun'],
    classes: [
      { classType: 'Sleeper', totalSeats: 288, availableSeats: 156, fare: 760 },
      { classType: '3A', totalSeats: 144, availableSeats: 62, fare: 1960 },
      { classType: '2A', totalSeats: 72, availableSeats: 25, fare: 2840 },
      { classType: '1A', totalSeats: 18, availableSeats: 5, fare: 4780 }
    ]
  },
  {
    trainNumber: '22436',
    trainName: 'Vande Bharat Express',
    source: 'New Delhi',
    destination: 'Varanasi',
    departureTime: '06:00',
    arrivalTime: '14:00',
    daysOfOperation: ['Tue', 'Wed', 'Fri', 'Sat', 'Sun'],
    classes: [
      { classType: 'CC', totalSeats: 312, availableSeats: 175, fare: 1790 },
      { classType: 'EC', totalSeats: 52, availableSeats: 18, fare: 3320 }
    ]
  }
];

const getNextMatchingDate = (daysOfOperation) => {
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const base = new Date();
  for (let offset = 1; offset <= 14; offset++) {
    const candidate = new Date(
      Date.UTC(base.getFullYear(), base.getMonth(), base.getDate() + offset)
    );
    if (daysOfOperation.includes(weekdays[candidate.getUTCDay()])) {
      return candidate;
    }
  }
  return new Date(Date.UTC(base.getFullYear(), base.getMonth(), base.getDate() + 1));
};

const seedDatabase = async () => {
  try {
    await connectDB();

    await Booking.deleteMany({});
    await Train.deleteMany({});
    await User.deleteMany({});

    const adminUser = await User.create({
      name: 'RailReserve Admin',
      email: 'admin@railreserve.com',
      password: 'Admin@123',
      role: 'admin'
    });

    const customerUser = await User.create({
      name: 'Aarav Sharma',
      email: 'customer@railreserve.com',
      password: 'Customer@123',
      role: 'customer'
    });

    const createdTrains = await Train.insertMany(seedTrains);

    // Seed two realistic bookings for the sample customer and adjust seat availability
    const rajdhani = createdTrains[0];
    const karnataka = createdTrains[2];

    const rajdhaniClass = rajdhani.classes.find((c) => c.classType === '3A');
    rajdhaniClass.availableSeats -= 2;
    await rajdhani.save();

    await Booking.create({
      pnr: 'RR84K92M7P',
      user: customerUser._id,
      train: rajdhani._id,
      journeyDate: getNextMatchingDate(rajdhani.daysOfOperation),
      classType: '3A',
      passengers: [
        { name: 'Aarav Sharma', age: 29, gender: 'Male', seatNumber: 'B1-49' },
        { name: 'Meera Sharma', age: 27, gender: 'Female', seatNumber: 'B1-50' }
      ],
      totalFare: rajdhaniClass.fare * 2,
      bookingStatus: 'Confirmed'
    });

    const karnatakaClass = karnataka.classes.find((c) => c.classType === 'Sleeper');
    await Booking.create({
      pnr: 'RR37X51N4Q',
      user: customerUser._id,
      train: karnataka._id,
      journeyDate: getNextMatchingDate(karnataka.daysOfOperation),
      classType: 'Sleeper',
      passengers: [
        { name: 'Aarav Sharma', age: 29, gender: 'Male', seatNumber: 'S2-32' }
      ],
      totalFare: karnatakaClass.fare,
      bookingStatus: 'Cancelled'
    });

    console.log('Database seeded successfully!');
    console.log(`Admin Login:    ${adminUser.email} / Admin@123`);
    console.log(`Customer Login: ${customerUser.email} / Customer@123`);
    console.log(`Trains seeded:  ${createdTrains.length}`);
  } catch (error) {
    console.error('Seeding error:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
