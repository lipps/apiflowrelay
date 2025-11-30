import axios from 'axios';

export class GeminiProvider {
  constructor(config) {
    this.config = config;
    this.client = axios.create({
      baseURL: 'https://generativelanguage.googleapis.com/v1beta',
      timeout: config.timeout || 30000
    });
  }

  async chat(messages, model = 'gemini-pro') {
    const startTime = Date.now();

    try {
      const contents = messages.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      const response = await this.client.post(
        `/models/${model}:generateContent?key=${this.config.apiKey}`,
        {
          contents,
          generationConfig: {
            maxOutputTokens: this.config.maxTokens || 4096,
            temperature: 0.7
          }
        }
      );

      const responseTime = Date.now() - startTime;

      return {
        success: true,
        data: {
          content: response.data.candidates[0].content.parts[0].text,
          usage: {
            input_tokens: response.data.usageMetadata?.promptTokenCount || 0,
            output_tokens: response.data.usageMetadata?.candidatesTokenCount || 0
          },
          provider: 'gemini',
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

  async completion(prompt, model = 'gemini-pro') {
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
