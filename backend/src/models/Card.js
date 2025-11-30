import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const cardSchema = new mongoose.Schema({
  cardId: {
    type: String,
    unique: true,
    default: () => `CARD-${uuidv4().slice(0, 8).toUpperCase()}`
  },
  cardKey: {
    type: String,
    required: true,
    unique: true
  },
  type: {
    type: String,
    enum: ['recharge', 'promotion', 'credit'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  credits: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['unused', 'used', 'expired'],
    default: 'unused'
  },
  batchId: {
    type: String,
    required: true
  },
  usedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  usedAt: {
    type: Date
  },
  expiresAt: {
    type: Date,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

cardSchema.index({ cardKey: 1 });
cardSchema.index({ batchId: 1 });
cardSchema.index({ status: 1, expiresAt: 1 });

export default mongoose.model('Card', cardSchema);
