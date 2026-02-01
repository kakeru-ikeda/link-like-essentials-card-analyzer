import { BedrockService } from './bedrock.service.js';
import { CardRepository } from '../repositories/card.repository.js';
import { AccessoryRepository } from '../repositories/accessory.repository.js';
import { AnalysisRepository } from '../repositories/analysis.repository.js';
import { CardWithDetail } from '../models/card.js';
import { Accessory } from '../models/accessory.js';
import { CardEffectAnalysisResult } from '../models/analysis-schema.js';
import { logger } from '../utils/logger.js';

export interface AnalyzeOptions {
  dryRun?: boolean;
  force?: boolean;
}

/**
 * Analyzer Service
 */
export class AnalyzerService {
  private bedrockService: BedrockService;
  private cardRepository: CardRepository;
  private accessoryRepository: AccessoryRepository;
  private analysisRepository: AnalysisRepository;

  constructor() {
    this.bedrockService = new BedrockService();
    this.cardRepository = new CardRepository();
    this.accessoryRepository = new AccessoryRepository();
    this.analysisRepository = new AnalysisRepository();
  }

  /**
   * Analyze a single card
   */
  async analyzeCard(
    card: CardWithDetail,
    options: AnalyzeOptions = {}
  ): Promise<CardEffectAnalysisResult> {
    logger.info(
      `Analyzing card ${card.id}: ${card.cardName} (${card.characterName})`
    );

    if (!card.detail) {
      throw new Error(`Card ${card.id} has no details`);
    }

    const { skillEffect, traitEffect } = card.detail;

    if (!skillEffect && !traitEffect) {
      throw new Error(`Card ${card.id} has no effects to analyze`);
    }

    // Check if already analyzed
    if (!options.force) {
      const existing = await this.analysisRepository.getCardAnalysis(card.id);
      if (existing) {
        logger.info(`Card ${card.id} already analyzed, skipping`);
        return existing;
      }
    }

    const result = await this.bedrockService.analyzeEffect(
      skillEffect,
      traitEffect
    );

    logger.info(`Analysis complete for card ${card.id}`);
    logger.info('\n--- LLM分析結果 ---');
    logger.info(JSON.stringify(result, null, 2));
    logger.info('--- 分析結果終了 ---\n');

    if (!options.dryRun) {
      await this.analysisRepository.saveCardAnalysis(card.id, result);
      logger.info(`Saved analysis for card ${card.id}`);
    } else {
      logger.info(`[DRY RUN] Would save analysis for card ${card.id}`);
    }

    return result;
  }

  /**
   * Analyze a single accessory
   */
  async analyzeAccessory(
    accessory: Accessory,
    options: AnalyzeOptions = {}
  ): Promise<CardEffectAnalysisResult> {
    logger.info(`Analyzing accessory ${accessory.id}: ${accessory.name}`);

    const { effect, traitEffect } = accessory;

    if (!effect && !traitEffect) {
      throw new Error(`Accessory ${accessory.id} has no effects to analyze`);
    }

    // Check if already analyzed
    if (!options.force) {
      const existing = await this.analysisRepository.getAccessoryAnalysis(
        accessory.id
      );
      if (existing) {
        logger.info(`Accessory ${accessory.id} already analyzed, skipping`);
        return existing;
      }
    }

    const result = await this.bedrockService.analyzeEffect(
      effect,
      traitEffect
    );

    logger.info(`Analysis complete for accessory ${accessory.id}`);
    logger.info('\n--- LLM分析結果 ---');
    logger.info(JSON.stringify(result, null, 2));
    logger.info('--- 分析結果終了 ---\n');

    if (!options.dryRun) {
      await this.analysisRepository.saveAccessoryAnalysis(accessory.id, result);
      logger.info(`Saved analysis for accessory ${accessory.id}`);
    } else {
      logger.info(`[DRY RUN] Would save analysis for accessory ${accessory.id}`);
    }

    return result;
  }
}
