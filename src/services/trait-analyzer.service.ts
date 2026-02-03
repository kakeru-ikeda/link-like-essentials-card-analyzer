import { BedrockService } from './bedrock.service.js';
import { HeartCollectRepository } from '../repositories/heart-collect.repository.js';
import { UnDrawRepository } from '../repositories/un-draw.repository.js';
import { logger } from '../utils/logger.js';
import {
  TraitAnalysisType,
  TraitAnalysisRequest,
  TraitAnalysisResponse,
  TargetCard,
  TargetAccessory,
} from '../models/trait-analysis.js';
import { getHeartCollectPrompt, getUnDrawPrompt } from '../prompts/index.js';
import { retryWithBackoff } from '../utils/retry.js';

/**
 * 特性効果分析サービス
 */
export class TraitAnalyzerService {
  private bedrockService: BedrockService;
  private heartCollectRepo: HeartCollectRepository;
  private unDrawRepo: UnDrawRepository;

  constructor() {
    this.bedrockService = new BedrockService();
    this.heartCollectRepo = new HeartCollectRepository();
    this.unDrawRepo = new UnDrawRepository();
  }

  /**
   * カードを分析
   */
  async analyzeCard(
    card: TargetCard,
    analysisType: TraitAnalysisType,
    options: { force?: boolean; dryRun?: boolean } = {}
  ): Promise<void> {
    const { force = false, dryRun = false } = options;

    // 既存チェック
    if (!force) {
      const exists = await this.checkExists(
        analysisType,
        card.cardId,
        null
      );
      if (exists) {
        logger.info(`Card ${card.cardId} already analyzed, skipping`);
        return;
      }
    }

    logger.info(
      `Analyzing card ${card.cardId} (${card.cardName}) for ${analysisType}`
    );

    // AI分析実行
    const request: TraitAnalysisRequest = {
      traitEffectText: card.traitEffect || '',
      traitName: card.traitName || '',
      cardName: card.cardName,
      characterName: card.characterName,
      analysisType,
    };

    const response = await retryWithBackoff(() =>
      this.analyzeWithAI(request)
    );

    // 保存
    if (!dryRun) {
      await this.saveAnalysis(
        analysisType,
        card.cardId,
        null,
        response
      );
    }

    logger.info(`Card ${card.cardId} analysis completed`);
  }

  /**
   * アクセサリーを分析
   */
  async analyzeAccessory(
    accessory: TargetAccessory,
    analysisType: TraitAnalysisType,
    options: { force?: boolean; dryRun?: boolean } = {}
  ): Promise<void> {
    const { force = false, dryRun = false } = options;

    // 既存チェック
    if (!force) {
      const exists = await this.checkExists(
        analysisType,
        null,
        accessory.accessoryId
      );
      if (exists) {
        logger.info(
          `Accessory ${accessory.accessoryId} already analyzed, skipping`
        );
        return;
      }
    }

    logger.info(
      `Analyzing accessory ${accessory.accessoryId} (${accessory.name}) for ${analysisType}`
    );

    // AI分析実行
    const request: TraitAnalysisRequest = {
      traitEffectText: accessory.traitEffect || '',
      traitName: accessory.traitName || '',
      cardName: accessory.name,
      analysisType,
    };

    const response = await retryWithBackoff(() =>
      this.analyzeWithAI(request)
    );

    // 保存
    if (!dryRun) {
      await this.saveAnalysis(
        analysisType,
        null,
        accessory.accessoryId,
        response
      );
    }

    logger.info(`Accessory ${accessory.accessoryId} analysis completed`);
  }

  /**
   * AI分析実行
   */
  private async analyzeWithAI(
    request: TraitAnalysisRequest
  ): Promise<TraitAnalysisResponse> {
    const systemPrompt =
      request.analysisType === TraitAnalysisType.HEART_COLLECT
        ? getHeartCollectPrompt()
        : getUnDrawPrompt();

    const userPrompt = this.buildUserPrompt(request);

    const rawResponse = await this.bedrockService.analyze(
      systemPrompt,
      userPrompt
    );

    // JSONをパース
    const parsed = this.parseAIResponse(rawResponse);

    return parsed;
  }

  /**
   * ユーザープロンプト構築
   */
  private buildUserPrompt(request: TraitAnalysisRequest): string {
    const parts: string[] = [];

    parts.push(`【特性名】`);
    parts.push(request.traitName || '（名前なし）');
    parts.push('');

    parts.push(`【特性効果テキスト】`);
    parts.push(request.traitEffectText);
    parts.push('');

    if (request.cardName) {
      parts.push(`【カード名】`);
      parts.push(request.cardName);
      parts.push('');
    }

    if (request.characterName) {
      parts.push(`【キャラクター名】`);
      parts.push(request.characterName);
      parts.push('');
    }

    return parts.join('\n');
  }

  /**
   * AI応答をパース
   */
  private parseAIResponse(rawResponse: string): TraitAnalysisResponse {
    try {
      // JSONブロック抽出（```jsonがある場合）
      const jsonMatch = rawResponse.match(/```json\s*([\s\S]*?)\s*```/);
      const jsonText = jsonMatch ? jsonMatch[1] : rawResponse;

      const parsed = JSON.parse(jsonText);

      // バリデーション
      if (
        !parsed.sectionAvailability ||
        !parsed.conditionDetail
      ) {
        throw new Error('Invalid AI response structure');
      }

      return parsed as TraitAnalysisResponse;
    } catch (error) {
      logger.error({ error, rawResponse }, 'Failed to parse AI response');
      throw new Error('AI response parsing failed');
    }
  }

  /**
   * 既存チェック
   */
  private async checkExists(
    analysisType: TraitAnalysisType,
    cardId: number | null,
    accessoryId: number | null
  ): Promise<boolean> {
    if (analysisType === TraitAnalysisType.HEART_COLLECT) {
      return cardId
        ? this.heartCollectRepo.existsByCardId(cardId)
        : this.heartCollectRepo.existsByAccessoryId(accessoryId!);
    } else {
      return cardId
        ? this.unDrawRepo.existsByCardId(cardId)
        : this.unDrawRepo.existsByAccessoryId(accessoryId!);
    }
  }

  /**
   * 分析結果を保存
   */
  private async saveAnalysis(
    analysisType: TraitAnalysisType,
    cardId: number | null,
    accessoryId: number | null,
    response: TraitAnalysisResponse
  ): Promise<void> {
    if (analysisType === TraitAnalysisType.HEART_COLLECT) {
      await this.heartCollectRepo.save(
        cardId,
        accessoryId,
        response.sectionAvailability,
        response.conditionDetail
      );
    } else {
      await this.unDrawRepo.save(
        cardId,
        accessoryId,
        response.sectionAvailability,
        response.conditionDetail
      );
    }
  }
}
