import mongoose from 'mongoose';

const upstreamProviderSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['aws', 'azure', 'gemini', 'openai', 'anthropic', 'custom'],
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'error'],
    default: 'active'
  },
  priority: {
    type: Number,
    default: 1,
    min: 1,
    max: 100
  },
  weight: {
    type: Number,
    default: 1,
    min: 0
  },
  config: {
    apiKey: String,
    endpoint: String,
    region: String,
    model: String,
    maxTokens: {
      type: Number,
      default: 4096
    },
    timeout: {
      type: Number,
      default: 30000
    },
    retryAttempts: {
      type: Number,
      default: 3
    }
  },
  pricing: {
    inputPerToken: {
      type: Number,
      default: 0
    },
    outputPerToken: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },
  stats: {
    totalRequests: {
      type: Number,
      default: 0
    },
    totalTokens: {
      type: Number,
      default: 0
    },
    totalCost: {
      type: Number,
      default: 0
    },
    successRate: {
      type: Number,
      default: 100
    },
    avgResponseTime: {
      type: Number,
      default: 0
    },
    lastUsedAt: {
      type: Date
    }
  },
  isActive: {
    type: Boolean,
    default: true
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

upstreamProviderSchema.index({ type: 1, priority: 1 });

export default mongoose.model('UpstreamProvider', upstreamProviderSchema);
