const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../../utils/logger');

class GeminiClient {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    if (!this.apiKey) {
      logger.warn('Gemini API key not configured. AI features will be limited.');
    } else {
      this.genAI = new GoogleGenerativeAI(this.apiKey);
      this.modelName = (process.env.GEMINI_MODEL || '').trim() || null;
      this.modelCandidates = (process.env.GEMINI_MODEL_CANDIDATES || '')
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean);
      this.apiVersion = (process.env.GEMINI_API_VERSION || 'v1beta').trim();
      this.baseUrl = (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com').trim();
      this.model = this.modelName ? this.genAI.getGenerativeModel({ model: this.modelName }) : null;
      this.hasTriedFallback = false;
      logger.info(
        `Gemini AI client initialized successfully (model: ${this.modelName || 'auto'})`
      );
    }
  }

  async listModels() {
    const url = `${this.baseUrl}/${this.apiVersion}/models?key=${this.apiKey}`;
    const response = await fetch(url, { method: 'GET' });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`ListModels failed: [${response.status} ${response.statusText}] ${text}`);
    }
    const data = await response.json();
    return Array.isArray(data?.models) ? data.models : [];
  }

  pickModelFromList(models) {
    if (!models.length) return null;
    const supportsGenerateContent = (model) =>
      Array.isArray(model.supportedGenerationMethods) &&
      model.supportedGenerationMethods.includes('generateContent');

    const byName = new Map(models.map((model) => [model.name, model]));
    for (const candidate of this.modelCandidates) {
      if (byName.has(candidate) && supportsGenerateContent(byName.get(candidate))) {
        return candidate;
      }
      // Some list responses use "models/..." names; allow passing bare names.
      const fullName = candidate.startsWith('models/') ? candidate : `models/${candidate}`;
      if (byName.has(fullName) && supportsGenerateContent(byName.get(fullName))) {
        return fullName;
      }
    }

    const preferred = [
      'models/gemini-1.5-flash',
      'models/gemini-1.5-pro',
      'models/gemini-1.0-pro',
    ];
    for (const pref of preferred) {
      if (byName.has(pref) && supportsGenerateContent(byName.get(pref))) {
        return pref;
      }
    }

    const firstSupported = models.find(supportsGenerateContent);
    return firstSupported ? firstSupported.name : null;
  }

  async selectFallbackModel() {
    try {
      const models = await this.listModels();
      const picked = this.pickModelFromList(models);
      if (!picked) {
        logger.error('No Gemini model supports generateContent for this API key.');
        return false;
      }
      this.modelName = picked;
      this.model = this.genAI.getGenerativeModel({ model: this.modelName });
      logger.warn(`Gemini model fallback selected: ${this.modelName}`);
      return true;
    } catch (error) {
      logger.error(`Gemini model fallback failed: ${error.message}`);
      return false;
    }
  }

  // Generate text using Gemini API (compatible with HuggingFace interface)
  async generateText(prompt, maxTokens = 500) {
    try {
      if (!this.apiKey) {
        throw new Error('Gemini API key not configured');
      }
      if (!this.model) {
        const selected = await this.selectFallbackModel();
        if (!selected) {
          throw new Error('No supported Gemini model available for this API key');
        }
      }

      const result = await this.model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: maxTokens,
          temperature: 0.7,
          topP: 0.9,
        },
      });

      const response = await result.response;
      const text = response.text();

      if (!text) {
        throw new Error('Empty response from Gemini API');
      }

      logger.info('Gemini API call successful');
      return text;
    } catch (error) {
      const message = error?.message || '';
      const modelNotFound =
        message.includes('models/') && message.includes('not found');

      if (modelNotFound && !this.hasTriedFallback) {
        this.hasTriedFallback = true;
        logger.error(
          `Gemini model not available: ${this.modelName || 'unknown'}. Trying fallback.`
        );
        const fallbackSelected = await this.selectFallbackModel();
        if (fallbackSelected) {
          return this.generateText(prompt, maxTokens);
        }
      }

      if (modelNotFound) {
        logger.error(
          `Gemini model not available: ${this.modelName || 'unknown'}. Set GEMINI_MODEL or GEMINI_MODEL_CANDIDATES to a supported model name.`
        );
      }
      logger.error(`Gemini API error: ${error.message}`);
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

module.exports = new GeminiClient();
