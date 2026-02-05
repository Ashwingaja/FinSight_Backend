const axios = require('axios');
const logger = require('../../utils/logger');

class HuggingFaceClient {
  constructor() {
    this.apiKey = process.env.HUGGINGFACE_API_KEY;
    this.model = process.env.HUGGINGFACE_MODEL || 'mistralai/Mistral-7B-Instruct-v0.2';
    this.apiUrl = `https://api-inference.huggingface.co/models/${this.model}`;
  }

  // Generate text using Hugging Face API
  async generateText(prompt, maxTokens = 500) {
    try {
      if (!this.apiKey) {
        throw new Error('Hugging Face API key not configured');
      }

      const response = await axios.post(
        this.apiUrl,
        {
          inputs: prompt,
          parameters: {
            max_new_tokens: maxTokens,
            temperature: 0.7,
            top_p: 0.9,
            return_full_text: false,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000, // 30 seconds
        }
      );

      if (response.data && response.data[0] && response.data[0].generated_text) {
        logger.info('Hugging Face API call successful');
        return response.data[0].generated_text;
      }

      throw new Error('Invalid response from Hugging Face API');
    } catch (error) {
      // Handle 410 Gone - model is deprecated or unavailable
      if (error.response?.status === 410) {
        logger.error(`Model ${this.model} is no longer available (410 Gone). Please update HUGGINGFACE_MODEL in .env to a working model like: mistralai/Mistral-7B-Instruct-v0.2`);
        throw new Error('AI model is unavailable. Please contact administrator.');
      }

      // Handle 503 - model is loading
      if (error.response?.status === 503) {
        logger.warn('Model is loading, retrying...');
        // Model is loading, wait and retry once
        await new Promise((resolve) => setTimeout(resolve, 10000));
        return this.generateText(prompt, maxTokens);
      }

      logger.error(`Hugging Face API error: ${error.message}`);
      throw error;
    }
  }

  // Generate chat completion
  async chat(messages, maxTokens = 500) {
    try {
      // Convert messages to prompt format
      let prompt = '';
      messages.forEach((msg) => {
        if (msg.role === 'system') {
          prompt += `System: ${msg.content}\n\n`;
        } else if (msg.role === 'user') {
          prompt += `User: ${msg.content}\n\n`;
        } else if (msg.role === 'assistant') {
          prompt += `Assistant: ${msg.content}\n\n`;
        }
      });
      prompt += 'Assistant: ';

      const response = await this.generateText(prompt, maxTokens);
      return response.trim();
    } catch (error) {
      logger.error(`Chat completion error: ${error.message}`);
      throw error;
    }
  }

  // Check if API is available
  async checkHealth() {
    try {
      await this.generateText('Hello', 10);
      return true;
    } catch (error) {
      return false;
    }
  }
}

module.exports = new HuggingFaceClient();
