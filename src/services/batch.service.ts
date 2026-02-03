import { TraitAnalyzerService } from './trait-analyzer.service.js';
import { TargetRepository } from '../repositories/target.repository.js';
import { logger } from '../utils/logger.js';
import { TraitAnalysisType } from '../models/trait-analysis.js';

export interface BatchOptions {
  analysisType?: TraitAnalysisType;
  cardId?: number;
  accessoryId?: number;
  force?: boolean;
  dryRun?: boolean;
  batchSize?: number;
  delayMs?: number;
}

/**
 * バッチ処理サービス
 */
export class BatchService {
  private traitAnalyzer: TraitAnalyzerService;
  private targetRepo: TargetRepository;

  constructor() {
    this.traitAnalyzer = new TraitAnalyzerService();
    this.targetRepo = new TargetRepository();
  }

  /**
   * バッチ処理実行
   */
  async runBatch(options: BatchOptions = {}): Promise<void> {
    const {
      analysisType,
      cardId,
      accessoryId,
      force = false,
      dryRun = false,
      batchSize = 10,
      delayMs = 1000,
    } = options;

    logger.info({ options }, 'Starting batch analysis');

    // 特定カード・アクセサリー指定がある場合
    if (cardId || accessoryId) {
      await this.analyzeSingle(
        analysisType!,
        cardId,
        accessoryId,
        force,
        dryRun
      );
      return;
    }

    // タイプ指定がない場合は全タイプ実行
    const types = analysisType
      ? [analysisType]
      : [TraitAnalysisType.HEART_COLLECT, TraitAnalysisType.UN_DRAW];

    for (const type of types) {
      logger.info(`Processing analysis type: ${type}`);
      await this.analyzeByType(type, { force, dryRun, batchSize, delayMs });
    }

    logger.info('Batch analysis completed');
  }

  /**
   * 特定カード・アクセサリーを分析
   */
  private async analyzeSingle(
    analysisType: TraitAnalysisType,
    cardId?: number,
    accessoryId?: number,
    force: boolean = false,
    dryRun: boolean = false
  ): Promise<void> {
    if (cardId) {
      const cards = await this.targetRepo.findTargetCards(analysisType);
      const card = cards.find((c) => c.cardId === cardId);
      if (!card) {
        throw new Error(`Card ${cardId} not found in target list`);
      }
      await this.traitAnalyzer.analyzeCard(card, analysisType, {
        force,
        dryRun,
      });
    } else if (accessoryId) {
      const accessories = await this.targetRepo.findTargetAccessories(
        analysisType
      );
      const accessory = accessories.find((a) => a.accessoryId === accessoryId);
      if (!accessory) {
        throw new Error(`Accessory ${accessoryId} not found in target list`);
      }
      await this.traitAnalyzer.analyzeAccessory(accessory, analysisType, {
        force,
        dryRun,
      });
    }
  }

  /**
   * タイプ別に全件分析
   */
  private async analyzeByType(
    analysisType: TraitAnalysisType,
    options: {
      force: boolean;
      dryRun: boolean;
      batchSize: number;
      delayMs: number;
    }
  ): Promise<void> {
    const { force, dryRun, batchSize, delayMs } = options;

    // カード分析
    const cards = await this.targetRepo.findTargetCards(analysisType);
    logger.info(`Found ${cards.length} target cards for ${analysisType}`);

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      try {
        await this.traitAnalyzer.analyzeCard(card, analysisType, {
          force,
          dryRun,
        });

        // バッチサイズごとに遅延
        if ((i + 1) % batchSize === 0 && i + 1 < cards.length) {
          logger.info(
            `Processed ${i + 1}/${cards.length} cards, waiting ${delayMs}ms...`
          );
          await this.delay(delayMs);
        }
      } catch (error) {
        logger.error(
          { error, cardId: card.cardId },
          `Failed to analyze card ${card.cardId}`
        );
      }
    }

    // アクセサリー分析
    const accessories = await this.targetRepo.findTargetAccessories(
      analysisType
    );
    logger.info(
      `Found ${accessories.length} target accessories for ${analysisType}`
    );

    for (let i = 0; i < accessories.length; i++) {
      const accessory = accessories[i];
      try {
        await this.traitAnalyzer.analyzeAccessory(accessory, analysisType, {
          force,
          dryRun,
        });

        // バッチサイズごとに遅延
        if ((i + 1) % batchSize === 0 && i + 1 < accessories.length) {
          logger.info(
            `Processed ${i + 1}/${accessories.length} accessories, waiting ${delayMs}ms...`
          );
          await this.delay(delayMs);
        }
      } catch (error) {
        logger.error(
          { error, accessoryId: accessory.accessoryId },
          `Failed to analyze accessory ${accessory.accessoryId}`
        );
      }
    }
  }

  /**
   * 遅延処理
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
