import UpstreamProvider from '../models/UpstreamProvider.js';
import { AWSProvider } from '../providers/awsProvider.js';
import { AzureProvider } from '../providers/azureProvider.js';
import { GeminiProvider } from '../providers/geminiProvider.js';

export class ProviderFactory {
  static async getProvider(providerId) {
    const provider = await UpstreamProvider.findById(providerId);

    if (!provider || !provider.isActive) {
      throw new Error('Provider not found or inactive');
    }

    const config = {
      apiKey: provider.config.apiKey,
      endpoint: provider.config.endpoint,
      region: provider.config.region,
      maxTokens: provider.config.maxTokens,
      timeout: provider.config.timeout,
      retryAttempts: provider.config.retryAttempts
    };

    switch (provider.type) {
      case 'aws':
        return new AWSProvider(config);
      case 'azure':
        return new AzureProvider(config);
      case 'gemini':
        return new GeminiProvider(config);
      default:
        throw new Error(`Unsupported provider type: ${provider.type}`);
    }
  }

  static async getProvidersByType(type) {
    const providers = await UpstreamProvider.find({
      type,
      isActive: true,
      status: 'active'
    }).sort({ priority: 1 });

    return providers.map(provider => ({
      id: provider._id,
      name: provider.name,
      weight: provider.weight,
      priority: provider.priority
    }));
  }

  static async getAvailableProviders() {
    const providers = await UpstreamProvider.find({
      isActive: true,
      status: 'active'
    }).sort({ priority: 1 });

    return providers;
  }

  static async selectProvider(type) {
    const providers = await this.getProvidersByType(type);

    if (providers.length === 0) {
      throw new Error(`No available providers for type: ${type}`);
    }

    const totalWeight = providers.reduce((sum, p) => sum + p.weight, 0);
    let random = Math.random() * totalWeight;

    for (const provider of providers) {
      random -= provider.weight;
      if (random <= 0) {
        return provider.id;
      }
    }

    return providers[0].id;
  }
}
