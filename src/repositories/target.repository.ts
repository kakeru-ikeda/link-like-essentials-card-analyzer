import { neon } from '@neondatabase/serverless';
import { getDatabaseUrl } from '../config/database.js';
import { logger } from '../utils/logger.js';
import {
  TargetCard,
  TargetAccessory,
  TraitAnalysisType,
} from '../models/trait-analysis.js';
import {
  buildHeartCollectWhereClause,
  buildUnDrawWhereClause,
} from '../config/traitKeywords.js';

/**
 * 分析対象カード・アクセサリー抽出Repository
 */
export class TargetRepository {
  private sql;

  constructor() {
    this.sql = neon(getDatabaseUrl());
  }

  /**
   * ハートコレクト対象カードを抽出
   */
  async findHeartCollectCards(): Promise<TargetCard[]> {
    logger.info('Fetching heart collect target cards...');

    const whereClause = buildHeartCollectWhereClause('cd.trait_effect');

    const query = `
      SELECT 
        c.id AS card_id,
        c.card_name,
        c.character_name,
        cd.trait_name,
        cd.trait_effect
      FROM cards c
      INNER JOIN card_details cd ON c.id = cd.card_id
      WHERE cd.trait_effect IS NOT NULL
        AND (
          ${whereClause}
        )
      ORDER BY c.id
    `;

    const rows = await this.sql(query);

    logger.info(`Found ${rows.length} heart collect target cards`);

    return rows.map((row: any) => ({
      cardId: row.card_id,
      cardName: row.card_name,
      characterName: row.character_name,
      traitName: row.trait_name,
      traitEffect: row.trait_effect,
    }));
  }

  /**
   * ハートコレクト対象アクセサリーを抽出
   */
  async findHeartCollectAccessories(): Promise<TargetAccessory[]> {
    logger.info('Fetching heart collect target accessories...');

    const whereClause = buildHeartCollectWhereClause('a.trait_effect');

    const query = `
      SELECT 
        a.id AS accessory_id,
        a.name,
        a.trait_name,
        a.trait_effect
      FROM card_accessories a
      WHERE a.trait_effect IS NOT NULL
        AND (
          ${whereClause}
        )
      ORDER BY a.id
    `;

    const rows = await this.sql(query);

    logger.info(`Found ${rows.length} heart collect target accessories`);

    return rows.map((row: any) => ({
      accessoryId: row.accessory_id,
      name: row.name,
      traitName: row.trait_name,
      traitEffect: row.trait_effect,
    }));
  }

  /**
   * アンドロー対象カードを抽出
   */
  async findUnDrawCards(): Promise<TargetCard[]> {
    logger.info('Fetching un-draw target cards...');

    const whereClause = buildUnDrawWhereClause('cd.trait_effect');

    const query = `
      SELECT 
        c.id AS card_id,
        c.card_name,
        c.character_name,
        cd.trait_name,
        cd.trait_effect
      FROM cards c
      INNER JOIN card_details cd ON c.id = cd.card_id
      WHERE cd.trait_effect IS NOT NULL
        AND (
          ${whereClause}
        )
      ORDER BY c.id
    `;

    const rows = await this.sql(query);

    logger.info(`Found ${rows.length} un-draw target cards`);

    return rows.map((row: any) => ({
      cardId: row.card_id,
      cardName: row.card_name,
      characterName: row.character_name,
      traitName: row.trait_name,
      traitEffect: row.trait_effect,
    }));
  }

  /**
   * アンドロー対象アクセサリーを抽出
   */
  async findUnDrawAccessories(): Promise<TargetAccessory[]> {
    logger.info('Fetching un-draw target accessories...');

    const whereClause = buildUnDrawWhereClause('a.trait_effect');

    const query = `
      SELECT 
        a.id AS accessory_id,
        a.name,
        a.trait_name,
        a.trait_effect
      FROM card_accessories a
      WHERE a.trait_effect IS NOT NULL
        AND (
          ${whereClause}
        )
      ORDER BY a.id
    `;

    const rows = await this.sql(query);

    logger.info(`Found ${rows.length} un-draw target accessories`);

    return rows.map((row: any) => ({
      accessoryId: row.accessory_id,
      name: row.name,
      traitName: row.trait_name,
      traitEffect: row.trait_effect,
    }));
  }

  /**
   * タイプに応じた対象カードを取得
   */
  async findTargetCards(
    analysisType: TraitAnalysisType
  ): Promise<TargetCard[]> {
    switch (analysisType) {
      case TraitAnalysisType.HEART_COLLECT:
        return this.findHeartCollectCards();
      case TraitAnalysisType.UN_DRAW:
        return this.findUnDrawCards();
      default:
        throw new Error(`Unknown analysis type: ${analysisType}`);
    }
  }

  /**
   * タイプに応じた対象アクセサリーを取得
   */
  async findTargetAccessories(
    analysisType: TraitAnalysisType
  ): Promise<TargetAccessory[]> {
    switch (analysisType) {
      case TraitAnalysisType.HEART_COLLECT:
        return this.findHeartCollectAccessories();
      case TraitAnalysisType.UN_DRAW:
        return this.findUnDrawAccessories();
      default:
        throw new Error(`Unknown analysis type: ${analysisType}`);
    }
  }
}
