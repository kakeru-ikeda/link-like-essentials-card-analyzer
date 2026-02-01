import { getDb } from '../config/database.js';
import { CardEffectAnalysisResult } from '../models/analysis-schema.js';
import { logger } from '../utils/logger.js';

/**
 * Analysis Repository
 */
export class AnalysisRepository {
  private db = getDb();

  /**
   * Save card effect analysis
   */
  async saveCardAnalysis(
    cardId: number,
    analysis: CardEffectAnalysisResult,
    version: string = '1.0.0'
  ): Promise<void> {
    const query = `
      INSERT INTO card_effect_analyses (
        card_id,
        skill_effect_types,
        trait_effect_types,
        section_availability,
        raw_response,
        analyzed_at,
        analysis_version
      ) VALUES ($1, $2, $3, $4, $5, NOW(), $6)
      ON CONFLICT (card_id) DO UPDATE SET
        skill_effect_types = EXCLUDED.skill_effect_types,
        trait_effect_types = EXCLUDED.trait_effect_types,
        section_availability = EXCLUDED.section_availability,
        raw_response = EXCLUDED.raw_response,
        analyzed_at = NOW(),
        analysis_version = EXCLUDED.analysis_version
    `;

    await this.db(query, [
      cardId,
      JSON.stringify(analysis.skillEffectTypes),
      JSON.stringify(analysis.traitEffectTypes),
      JSON.stringify(analysis.sectionAvailability),
      JSON.stringify(analysis),
      version,
    ]);

    logger.info(`Saved analysis for card ${cardId}`);
  }

  /**
   * Save accessory effect analysis
   */
  async saveAccessoryAnalysis(
    accessoryId: number,
    analysis: CardEffectAnalysisResult,
    version: string = '1.0.0'
  ): Promise<void> {
    const query = `
      INSERT INTO accessory_effect_analyses (
        accessory_id,
        skill_effect_types,
        trait_effect_types,
        section_availability,
        raw_response,
        analyzed_at,
        analysis_version
      ) VALUES ($1, $2, $3, $4, $5, NOW(), $6)
      ON CONFLICT (accessory_id) DO UPDATE SET
        skill_effect_types = EXCLUDED.skill_effect_types,
        trait_effect_types = EXCLUDED.trait_effect_types,
        section_availability = EXCLUDED.section_availability,
        raw_response = EXCLUDED.raw_response,
        analyzed_at = NOW(),
        analysis_version = EXCLUDED.analysis_version
    `;

    await this.db(query, [
      accessoryId,
      JSON.stringify(analysis.skillEffectTypes),
      JSON.stringify(analysis.traitEffectTypes),
      JSON.stringify(analysis.sectionAvailability),
      JSON.stringify(analysis),
      version,
    ]);

    logger.info(`Saved analysis for accessory ${accessoryId}`);
  }

  /**
   * Get card analysis by card ID
   */
  async getCardAnalysis(
    cardId: number
  ): Promise<CardEffectAnalysisResult | null> {
    const query = `
      SELECT raw_response
      FROM card_effect_analyses
      WHERE card_id = $1
    `;

    const result = await this.db(query, [cardId]);

    if (result.length === 0) {
      return null;
    }

    return result[0].raw_response as CardEffectAnalysisResult;
  }

  /**
   * Get accessory analysis by accessory ID
   */
  async getAccessoryAnalysis(
    accessoryId: number
  ): Promise<CardEffectAnalysisResult | null> {
    const query = `
      SELECT raw_response
      FROM accessory_effect_analyses
      WHERE accessory_id = $1
    `;

    const result = await this.db(query, [accessoryId]);

    if (result.length === 0) {
      return null;
    }

    return result[0].raw_response as CardEffectAnalysisResult;
  }
}
