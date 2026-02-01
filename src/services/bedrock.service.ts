import {
  BedrockRuntimeClient,
  ConverseCommand,
  ConverseCommandInput,
} from '@aws-sdk/client-bedrock-runtime';
import { createBedrockClient, getBedrockConfig } from '../config/bedrock.js';
import { loadSystemPrompt, createAnalysisPrompt } from '../prompts/index.js';
import { CardEffectAnalysisResult } from '../models/analysis-schema.js';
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
  private systemPrompt: string;
  private tokenLogPath: string;

  constructor() {
    this.client = createBedrockClient();
    this.modelId = getBedrockConfig().modelId;
    this.systemPrompt = loadSystemPrompt();
    // ログファイルのパスを設定（プロジェクトルート/logs/token-usage.jsonl）
    this.tokenLogPath = join(process.cwd(), 'logs', 'token-usage.jsonl');
  }

  /**
   * Analyze card effect using Bedrock Converse API
   */
  async analyzeEffect(
    skillEffect: string | null,
    traitEffect: string | null
  ): Promise<CardEffectAnalysisResult> {
    const userPrompt = createAnalysisPrompt(skillEffect, traitEffect);

    logger.debug('Sending analysis request to Bedrock...');
    logger.debug({ skillEffect, traitEffect });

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
          text: this.systemPrompt,
        },
        // キャッシュチェックポイントを設定してsystemプロンプトをキャッシュ
        {
          cachePoint: {
            type: 'default',
          },
        },
      ],
      inferenceConfig: {
        maxTokens: 4096,
        temperature: 0.0, // 再現性のため0に設定
      },
    };

    const command = new ConverseCommand(input);

    const response = await retry(() => this.client.send(command), {
      maxAttempts: 3,
      delay: 1000,
      backoff: true,
    });

    // プロンプトキャッシュの統計情報をログに出力
    if (response.usage) {
      logger.info('=== Bedrock Usage Statistics ===');
      logger.info(`Input tokens: ${response.usage.inputTokens || 0}`);
      logger.info(`Output tokens: ${response.usage.outputTokens || 0}`);
      logger.info(`Total tokens: ${response.usage.totalTokens || 0}`);
      
      // キャッシュの統計情報
      const cacheReadTokens = (response as any).usage?.cacheReadInputTokens;
      const cacheWriteTokens = (response as any).usage?.cacheWriteInputTokens;
      
      if (cacheReadTokens !== undefined) {
        logger.info(`Cache read tokens: ${cacheReadTokens}`);
        logger.info(`💰 Cache hit! コスト削減されました`);
      }
      
      if (cacheWriteTokens !== undefined) {
        logger.info(`Cache write tokens: ${cacheWriteTokens}`);
      }
      
      logger.info('================================\n');

      // JSONL形式で外部ログファイルに記録
      this.logTokenUsage({
        timestamp: new Date().toISOString(),
        modelId: this.modelId,
        inputTokens: response.usage.inputTokens || 0,
        outputTokens: response.usage.outputTokens || 0,
        totalTokens: response.usage.totalTokens || 0,
        cacheReadTokens: cacheReadTokens || 0,
        cacheWriteTokens: cacheWriteTokens || 0,
        skillEffect,
        traitEffect,
      });
    }

    if (!response.output?.message?.content?.[0]) {
      throw new Error('No response from Bedrock');
    }

    const responseText =
      'text' in response.output.message.content[0]
        ? response.output.message.content[0].text
        : '';

    if (!responseText) {
      throw new Error('Empty response from Bedrock');
    }

    logger.info('\n=== Bedrock生レスポンス ===');
    logger.info(responseText);
    logger.info('=== レスポンス終了 ===\n');

    // Extract JSON from response
    const result = this.extractJSON(responseText);

    // Validate result
    this.validateAnalysisResult(result);

    return result;
  }

  /**
   * Extract JSON from response text
   */
  private extractJSON(text: string): CardEffectAnalysisResult {
    // Try to find JSON in code block
    const codeBlockMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch) {
      return JSON.parse(codeBlockMatch[1]);
    }

    // Try to parse as is
    try {
      return JSON.parse(text);
    } catch (e) {
      logger.error('Failed to parse JSON response', { text });
      throw new Error('Invalid JSON response from Bedrock');
    }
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
    skillEffect: string | null;
    traitEffect: string | null;
  }): void {
    try {
      const logEntry = JSON.stringify(usage) + '\n';
      appendFileSync(this.tokenLogPath, logEntry, 'utf-8');
      logger.debug(`Token usage logged to ${this.tokenLogPath}`);
    } catch (error) {
      logger.error('Failed to write token usage log', { error });
    }
  }

  /**
   * Validate analysis result structure
   */
  private validateAnalysisResult(result: any): void {
    if (!result || typeof result !== 'object') {
      throw new Error('Invalid analysis result: not an object');
    }

    const required = [
      'skillEffectTypes',
      'traitEffectTypes',
      'sectionAvailability',
      'triggers',
      'effects',
      'unknownEffects',
      'reasoning',
    ];

    for (const field of required) {
      if (!(field in result)) {
        throw new Error(`Invalid analysis result: missing field ${field}`);
      }
    }

    if (!Array.isArray(result.skillEffectTypes)) {
      throw new Error('Invalid analysis result: skillEffectTypes must be array');
    }

    if (!Array.isArray(result.traitEffectTypes)) {
      throw new Error(
        'Invalid analysis result: traitEffectTypes must be array'
      );
    }

    if (!Array.isArray(result.triggers)) {
      throw new Error('Invalid analysis result: triggers must be array');
    }

    if (!Array.isArray(result.effects)) {
      throw new Error('Invalid analysis result: effects must be array');
    }

    if (!Array.isArray(result.unknownEffects)) {
      throw new Error('Invalid analysis result: unknownEffects must be array');
    }

    if (typeof result.sectionAvailability !== 'object') {
      throw new Error(
        'Invalid analysis result: sectionAvailability must be object'
      );
    }

    if (typeof result.reasoning !== 'string') {
      throw new Error('Invalid analysis result: reasoning must be string');
    }
  }
}
