import {
  BedrockRuntimeClient,
  ConverseCommand,
  ConverseCommandInput,
} from '@aws-sdk/client-bedrock-runtime';
import { createBedrockClient, getBedrockConfig } from '../config/bedrock.js';
import { logger } from '../utils/logger.js';
import { retry } from '../utils/retry.js';
import { appendFileSync } from 'fs';
import { join } from 'path';

/**
 * Bedrock Service for AI analysis
 */
export class BedrockService {
  private client: BedrockRuntimeClient;
  private modelId: string;
  private tokenLogPath: string;

  constructor() {
    this.client = createBedrockClient();
    this.modelId = getBedrockConfig().modelId;
    // ログファイルのパスを設定（プロジェクトルート/logs/token-usage.jsonl）
    this.tokenLogPath = join(process.cwd(), 'logs', 'token-usage.jsonl');
  }

  /**
   * Analyze trait effect using Bedrock Converse API
   */
  async analyze(systemPrompt: string, userPrompt: string): Promise<string> {
    logger.debug('Sending analysis request to Bedrock...');

    const input: ConverseCommandInput = {
      modelId: this.modelId,
      messages: [
        {
          role: 'user',
          content: [
            {
              text: userPrompt,
            },
          ],
        },
      ],
      system: [
        {
          text: systemPrompt,
        },
      ],
    };

    const command = new ConverseCommand(input);
    const response = await retry(() => this.client.send(command));

    if (!response.output?.message?.content?.[0]?.text) {
      throw new Error('Invalid response from Bedrock');
    }

    const result = response.output.message.content[0].text;

    // Log token usage
    if (response.usage) {
      this.logTokenUsage({
        timestamp: new Date().toISOString(),
        modelId: this.modelId,
        inputTokens: response.usage.inputTokens || 0,
        outputTokens: response.usage.outputTokens || 0,
        totalTokens: response.usage.totalTokens || 0,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        userPrompt,
      });
    }

    return result;
  }

  /**
   * Log token usage to JSONL file
   */
  private logTokenUsage(usage: {
    timestamp: string;
    modelId: string;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
    userPrompt: string;
  }): void {
    try {
      const logEntry = JSON.stringify(usage) + '\n';
      appendFileSync(this.tokenLogPath, logEntry, 'utf-8');
      logger.debug(`Token usage logged to ${this.tokenLogPath}`);
    } catch (error) {
      logger.error({ error }, 'Failed to write token usage log');
    }
  }
}
