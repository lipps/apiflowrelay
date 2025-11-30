import axios from 'axios';

export class AWSProvider {
  constructor(config) {
    this.config = config;
    this.client = axios.create({
      baseURL: `https://bedrock-runtime.${config.region}.amazonaws.com`,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        'x-amz-target': 'AWSBedrockRuntime.InvokeModel'
      }
    });
  }

  async chat(messages, model = 'anthropic.claude-3-sonnet-20240229-v1:0') {
    const startTime = Date.now();

    try {
      const body = {
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: this.config.maxTokens || 4096,
        messages: messages.map(msg => ({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content
        }))
      };

      const response = await this.client.post(`/model/${model}/invoke`, body, {
        headers: {
          'x-api-key': this.config.apiKey
        }
      });

      const responseTime = Date.now() - startTime;

      return {
        success: true,
        data: {
          content: response.data.content[0].text,
          usage: {
            input_tokens: response.data.usage.input_tokens,
            output_tokens: response.data.usage.output_tokens
          },
          provider: 'aws',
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

  async completion(prompt, model = 'anthropic.claude-3-sonnet-20240229-v1:0') {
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
