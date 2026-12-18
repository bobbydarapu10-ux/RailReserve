import express from 'express';
import {
  getTrains,
  getTrainById,
  createTrain,
  updateTrain,
  deleteTrain
} from '../controllers/trainController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router
  .route('/')
  .get(getTrains)
  .post(protect, authorize('admin'), createTrain);

router
  .route('/:id')
  .get(getTrainById)
  .put(protect, authorize('admin'), updateTrain)
  .delete(protect, authorize('admin'), deleteTrain);

export default router;
