import { AnalyzerService, AnalyzeOptions } from './analyzer.service.js';
import { CardRepository } from '../repositories/card.repository.js';
import { AccessoryRepository } from '../repositories/accessory.repository.js';
import { logger } from '../utils/logger.js';
import { sleep } from '../utils/retry.js';

export interface BatchOptions extends AnalyzeOptions {
  batchSize?: number;
  delayMs?: number;
  cardsOnly?: boolean;
  accessoriesOnly?: boolean;
  cardId?: number;
  accessoryId?: number;
}

/**
 * Batch Service for processing multiple cards/accessories
 */
export class BatchService {
  private analyzerService: AnalyzerService;
  private cardRepository: CardRepository;
  private accessoryRepository: AccessoryRepository;

  constructor() {
    this.analyzerService = new AnalyzerService();
    this.cardRepository = new CardRepository();
    this.accessoryRepository = new AccessoryRepository();
  }

  /**
   * Run batch analysis
   */
  async runBatch(options: BatchOptions = {}): Promise<void> {
    const {
      batchSize = parseInt(process.env.BATCH_SIZE || '10', 10),
      delayMs = parseInt(process.env.DELAY_MS || '1000', 10),
      cardsOnly = false,
      accessoriesOnly = false,
      cardId,
      accessoryId,
    } = options;

    logger.info('Starting batch analysis', {
      batchSize,
      delayMs,
      cardsOnly,
      accessoriesOnly,
    });

    // Analyze specific card
    if (cardId) {
      await this.analyzeSpecificCard(cardId, options);
      return;
    }

    // Analyze specific accessory
    if (accessoryId) {
      await this.analyzeSpecificAccessory(accessoryId, options);
      return;
    }

    // Analyze all cards
    if (!accessoriesOnly) {
      await this.analyzeCards(batchSize, delayMs, options);
    }

    // Analyze all accessories
    if (!cardsOnly) {
      await this.analyzeAccessories(batchSize, delayMs, options);
    }

    logger.info('Batch analysis complete');
  }

  /**
   * Analyze specific card
   */
  private async analyzeSpecificCard(
    cardId: number,
    options: AnalyzeOptions
  ): Promise<void> {
    logger.info(`Analyzing specific card: ${cardId}`);
    const card = await this.cardRepository.getCardWithDetail(cardId);

    if (!card) {
      throw new Error(`Card ${cardId} not found`);
    }

    await this.analyzerService.analyzeCard(card, options);
  }

  /**
   * Analyze specific accessory
   */
  private async analyzeSpecificAccessory(
    accessoryId: number,
    options: AnalyzeOptions
  ): Promise<void> {
    logger.info(`Analyzing specific accessory: ${accessoryId}`);
    const accessory =
      await this.accessoryRepository.getAccessoryById(accessoryId);

    if (!accessory) {
      throw new Error(`Accessory ${accessoryId} not found`);
    }

    await this.analyzerService.analyzeAccessory(accessory, options);
  }

  /**
   * Analyze all cards in batches
   */
  private async analyzeCards(
    batchSize: number,
    delayMs: number,
    options: AnalyzeOptions
  ): Promise<void> {
    logger.info('Fetching unanalyzed cards...');

    const cards = options.force
      ? await this.cardRepository.getAllCardsWithDetails()
      : await this.cardRepository.getUnanalyzedCards(batchSize);

    logger.info(`Found ${cards.length} cards to analyze`);

    let processed = 0;
    let failed = 0;

    for (const card of cards) {
      try {
        await this.analyzerService.analyzeCard(card, options);
        processed++;

        // Add delay between requests
        if (delayMs > 0 && processed < cards.length) {
          logger.debug(`Waiting ${delayMs}ms before next request...`);
          await sleep(delayMs);
        }
      } catch (error) {
        logger.error(`Failed to analyze card ${card.id}`, error);
        failed++;
      }
    }

    logger.info(`Cards processed: ${processed}, failed: ${failed}`);
  }

  /**
   * Analyze all accessories in batches
   */
  private async analyzeAccessories(
    batchSize: number,
    delayMs: number,
    options: AnalyzeOptions
  ): Promise<void> {
    logger.info('Fetching unanalyzed accessories...');

    const accessories = options.force
      ? await this.accessoryRepository.getAllAccessories()
      : await this.accessoryRepository.getUnanalyzedAccessories(batchSize);

    logger.info(`Found ${accessories.length} accessories to analyze`);

    let processed = 0;
    let failed = 0;

    for (const accessory of accessories) {
      try {
        await this.analyzerService.analyzeAccessory(accessory, options);
        processed++;

        // Add delay between requests
        if (delayMs > 0 && processed < accessories.length) {
          logger.debug(`Waiting ${delayMs}ms before next request...`);
          await sleep(delayMs);
        }
      } catch (error) {
        logger.error(`Failed to analyze accessory ${accessory.id}`, error);
        failed++;
      }
    }

    logger.info(`Accessories processed: ${processed}, failed: ${failed}`);
  }
}
