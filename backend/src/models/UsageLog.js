import mongoose from 'mongoose';

const usageLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  apiKeyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ApiKey',
    required: true
  },
  providerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'UpstreamProvider',
    required: true
  },
  requestId: {
    type: String,
    required: true
  },
  endpoint: {
    type: String,
    required: true
  },
  model: {
    type: String,
    required: true
  },
  inputTokens: {
    type: Number,
    default: 0
  },
  outputTokens: {
    type: Number,
    default: 0
  },
  totalTokens: {
    type: Number,
    default: 0
  },
  cost: {
    type: Number,
    default: 0
  },
  responseTime: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['success', 'error', 'timeout'],
    default: 'success'
  },
  errorMessage: {
    type: String
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

usageLogSchema.index({ userId: 1, createdAt: -1 });
usageLogSchema.index({ apiKeyId: 1, createdAt: -1 });
usageLogSchema.index({ providerId: 1, createdAt: -1 });

export default mongoose.model('UsageLog', usageLogSchema);
