#!/usr/bin/env node

import { Command } from 'commander';
import dotenv from 'dotenv';
import { BatchService } from './services/batch.service.js';
import { logger } from './utils/logger.js';

// Load environment variables
dotenv.config();

const program = new Command();

program
  .name('card-analyzer')
  .description('AI-powered card effect analyzer for Link-Like Essentials')
  .version('1.0.0');

program
  .command('analyze')
  .description('Analyze card and accessory effects')
  .option('--all', 'Analyze all cards and accessories')
  .option('--cards-only', 'Analyze cards only')
  .option('--accessories-only', 'Analyze accessories only')
  .option('--card-id <id>', 'Analyze specific card by ID', parseInt)
  .option('--accessory-id <id>', 'Analyze specific accessory by ID', parseInt)
  .option('--force', 'Re-analyze already analyzed items')
  .option('--dry-run', 'Run without saving to database')
  .option('--batch-size <size>', 'Batch size', parseInt)
  .option('--delay-ms <ms>', 'Delay between requests in ms', parseInt)
  .action(async (options) => {
    try {
      logger.info('Card Effect Analyzer started');
      logger.info({ options });

      const batchService = new BatchService();

      await batchService.runBatch({
        cardsOnly: options.cardsOnly,
        accessoriesOnly: options.accessoriesOnly,
        cardId: options.cardId,
        accessoryId: options.accessoryId,
        force: options.force,
        dryRun: options.dryRun,
        batchSize: options.batchSize,
        delayMs: options.delayMs,
      });

      logger.info('Card Effect Analyzer completed successfully');
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, 'Card Effect Analyzer failed');
      process.exit(1);
    }
  });

program.parse();
