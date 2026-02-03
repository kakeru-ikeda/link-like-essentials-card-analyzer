#!/usr/bin/env node

import { Command } from 'commander';
import dotenv from 'dotenv';
import { BatchService } from './services/batch.service.js';
import { logger } from './utils/logger.js';
import { TraitAnalysisType } from './models/trait-analysis.js';

// Load environment variables
dotenv.config();

const program = new Command();

program
  .name('trait-analyzer')
  .description('AI-powered trait effect analyzer for Link-Like Essentials')
  .version('2.0.0');

program
  .command('analyze')
  .description('Analyze trait effects (heart collect / un-draw)')
  .option(
    '--type <type>',
    'Analysis type: heart-collect or un-draw'
  )
  .option('--card-id <id>', 'Analyze specific card by ID', parseInt)
  .option('--accessory-id <id>', 'Analyze specific accessory by ID', parseInt)
  .option('--force', 'Re-analyze already analyzed items')
  .option('--dry-run', 'Run without saving to database')
  .option('--batch-size <size>', 'Batch size', parseInt, 10)
  .option('--delay-ms <ms>', 'Delay between requests in ms', parseInt, 1000)
  .action(async (options) => {
    try {
      logger.info('Trait Effect Analyzer started');
      logger.info({ options });

      // タイプ変換
      let analysisType: TraitAnalysisType | undefined;
      if (options.type) {
        if (options.type === 'heart-collect') {
          analysisType = TraitAnalysisType.HEART_COLLECT;
        } else if (options.type === 'un-draw') {
          analysisType = TraitAnalysisType.UN_DRAW;
        } else {
          throw new Error(
            `Invalid analysis type: ${options.type}. Use 'heart-collect' or 'un-draw'`
          );
        }
      }

      const batchService = new BatchService();

      await batchService.runBatch({
        analysisType,
        cardId: options.cardId,
        accessoryId: options.accessoryId,
        force: options.force,
        dryRun: options.dryRun,
        batchSize: options.batchSize,
        delayMs: options.delayMs,
      });

      logger.info('Trait Effect Analyzer completed successfully');
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, 'Card Effect Analyzer failed');
      process.exit(1);
    }
  });

program.parse();
