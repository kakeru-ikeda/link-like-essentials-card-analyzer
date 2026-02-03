import { neon } from '@neondatabase/serverless';
import { getDatabaseUrl } from '../config/database.js';
import { logger } from '../utils/logger.js';
import {
  HeartCollectAnalysis,
  ConditionDetail,
  SectionType,
} from '../models/trait-analysis.js';

/**
 * ハートコレクト分析結果Repository
 */
export class HeartCollectRepository {
  private sql;

  constructor() {
    this.sql = neon(getDatabaseUrl());
  }

  /**
   * 分析結果を保存（UPSERT）
   */
  async save(
    cardId: number | null,
    accessoryId: number | null,
    sectionAvailability: Record<SectionType, boolean>,
    conditionDetail: ConditionDetail
  ): Promise<void> {
    if (cardId && accessoryId) {
      throw new Error('Cannot specify both cardId and accessoryId');
    }

    if (!cardId && !accessoryId) {
      throw new Error('Must specify either cardId or accessoryId');
    }

    const query = cardId
      ? `
        INSERT INTO heart_collect_analyses (
          card_id,
          section_1,
          section_2,
          section_3,
          section_4,
          section_5,
          section_fever,
          condition_detail,
          analyzed_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        ON CONFLICT (card_id)
        DO UPDATE SET
          section_1 = EXCLUDED.section_1,
          section_2 = EXCLUDED.section_2,
          section_3 = EXCLUDED.section_3,
          section_4 = EXCLUDED.section_4,
          section_5 = EXCLUDED.section_5,
          section_fever = EXCLUDED.section_fever,
          condition_detail = EXCLUDED.condition_detail,
          analyzed_at = NOW()
      `
      : `
        INSERT INTO heart_collect_analyses (
          accessory_id,
          section_1,
          section_2,
          section_3,
          section_4,
          section_5,
          section_fever,
          condition_detail,
          analyzed_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        ON CONFLICT (accessory_id)
        DO UPDATE SET
          section_1 = EXCLUDED.section_1,
          section_2 = EXCLUDED.section_2,
          section_3 = EXCLUDED.section_3,
          section_4 = EXCLUDED.section_4,
          section_5 = EXCLUDED.section_5,
          section_fever = EXCLUDED.section_fever,
          condition_detail = EXCLUDED.condition_detail,
          analyzed_at = NOW()
      `;

    const params = [
      cardId || accessoryId,
      sectionAvailability['1'],
      sectionAvailability['2'],
      sectionAvailability['3'],
      sectionAvailability['4'],
      sectionAvailability['5'],
      sectionAvailability['fever'],
      JSON.stringify(conditionDetail),
    ];

    await this.sql(query, params);

    logger.info(
      `Saved heart collect analysis for ${cardId ? `card ${cardId}` : `accessory ${accessoryId}`}`
    );
  }

  /**
   * カードの分析結果が存在するかチェック
   */
  async existsByCardId(cardId: number): Promise<boolean> {
    const result = await this.sql(
      'SELECT 1 FROM heart_collect_analyses WHERE card_id = $1',
      [cardId]
    );
    return result.length > 0;
  }

  /**
   * アクセサリーの分析結果が存在するかチェック
   */
  async existsByAccessoryId(accessoryId: number): Promise<boolean> {
    const result = await this.sql(
      'SELECT 1 FROM heart_collect_analyses WHERE accessory_id = $1',
      [accessoryId]
    );
    return result.length > 0;
  }

  /**
   * カードの分析結果を取得
   */
  async findByCardId(cardId: number): Promise<HeartCollectAnalysis | null> {
    const rows = await this.sql(
      'SELECT * FROM heart_collect_analyses WHERE card_id = $1',
      [cardId]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
    return this.mapToModel(row);
  }

  /**
   * アクセサリーの分析結果を取得
   */
  async findByAccessoryId(
    accessoryId: number
  ): Promise<HeartCollectAnalysis | null> {
    const rows = await this.sql(
      'SELECT * FROM heart_collect_analyses WHERE accessory_id = $1',
      [accessoryId]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
    return this.mapToModel(row);
  }

  private mapToModel(row: any): HeartCollectAnalysis {
    return {
      id: row.id,
      cardId: row.card_id,
      accessoryId: row.accessory_id,
      section1: row.section_1,
      section2: row.section_2,
      section3: row.section_3,
      section4: row.section_4,
      section5: row.section_5,
      sectionFever: row.section_fever,
      conditionDetail: row.condition_detail as ConditionDetail,
      analyzedAt: new Date(row.analyzed_at),
    };
  }
}
