import axios from 'axios';

export class AzureProvider {
  constructor(config) {
    this.config = config;
    this.client = axios.create({
      baseURL: `${config.endpoint}/openai/deployments`,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        'api-key': config.apiKey
      }
    });
  }

  async chat(messages, model = 'gpt-4') {
    const startTime = Date.now();

    try {
      const response = await this.client.post(
        `/${model}/chat/completions?api-version=2024-02-15-preview`,
        {
          messages: messages.map(msg => ({
            role: msg.role,
            content: msg.content
          })),
          max_tokens: this.config.maxTokens || 4096,
          temperature: 0.7
        }
      );

      const responseTime = Date.now() - startTime;

      return {
        success: true,
        data: {
          content: response.data.choices[0].message.content,
          usage: {
            input_tokens: response.data.usage.prompt_tokens,
            output_tokens: response.data.usage.completion_tokens
          },
          provider: 'azure',
          model
        },
        responseTime
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data || error.message,
        responseTime: Date.now() - startTime
      };
    }
  }

  async completion(prompt, model = 'gpt-4') {
    const messages = [{ role: 'user', content: prompt }];
    return await this.chat(messages, model);
  }

  async getUsage() {
    return {
      input_tokens: 0,
      output_tokens: 0,
      total_tokens: 0
    };
  }
}
