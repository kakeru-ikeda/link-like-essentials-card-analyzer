import { getDb } from '../config/database.js';
import { CardWithDetail, CardDetail } from '../models/card.js';
import { logger } from '../utils/logger.js';

/**
 * Card Repository
 */
export class CardRepository {
  private db = getDb();

  /**
   * Get card with details by ID
   */
  async getCardWithDetail(cardId: number): Promise<CardWithDetail | null> {
    const query = `
      SELECT 
        c.id,
        c.card_name,
        c.character_name,
        c.rarity,
        c.limited,
        c.style_type,
        cd.id as detail_id,
        cd.card_id as detail_card_id,
        cd.skill_effect,
        cd.trait_effect,
        cd.skill_name,
        cd.trait_name
      FROM cards c
      LEFT JOIN card_details cd ON c.id = cd.card_id
      WHERE c.id = $1
    `;

    const result = await this.db(query, [cardId]);

    if (result.length === 0) {
      return null;
    }

    const row = result[0];

    return {
      id: row.id,
      cardName: row.card_name,
      characterName: row.character_name,
      rarity: row.rarity,
      limited: row.limited,
      styleType: row.style_type,
      detail: row.detail_id
        ? {
            id: row.detail_id,
            cardId: row.detail_card_id,
            skillEffect: row.skill_effect,
            traitEffect: row.trait_effect,
            skillName: row.skill_name,
            traitName: row.trait_name,
          }
        : null,
    };
  }

  /**
   * Get unanalyzed cards
   */
  async getUnanalyzedCards(limit: number = 10): Promise<CardWithDetail[]> {
    const query = `
      SELECT 
        c.id,
        c.card_name,
        c.character_name,
        c.rarity,
        c.limited,
        c.style_type,
        cd.id as detail_id,
        cd.card_id as detail_card_id,
        cd.skill_effect,
        cd.trait_effect,
        cd.skill_name,
        cd.trait_name
      FROM cards c
      INNER JOIN card_details cd ON c.id = cd.card_id
      LEFT JOIN card_effect_analyses cea ON c.id = cea.card_id
      WHERE cea.id IS NULL
        AND (cd.skill_effect IS NOT NULL OR cd.trait_effect IS NOT NULL)
      ORDER BY c.id
      LIMIT $1
    `;

    const result = await this.db(query, [limit]);

    return result.map((row: any) => ({
      id: row.id,
      cardName: row.card_name,
      characterName: row.character_name,
      rarity: row.rarity,
      limited: row.limited,
      styleType: row.style_type,
      detail: {
        id: row.detail_id,
        cardId: row.detail_card_id,
        skillEffect: row.skill_effect,
        traitEffect: row.trait_effect,
        skillName: row.skill_name,
        traitName: row.trait_name,
      },
    }));
  }

  /**
   * Get all cards with details
   */
  async getAllCardsWithDetails(): Promise<CardWithDetail[]> {
    const query = `
      SELECT 
        c.id,
        c.card_name,
        c.character_name,
        c.rarity,
        c.limited,
        c.style_type,
        cd.id as detail_id,
        cd.card_id as detail_card_id,
        cd.skill_effect,
        cd.trait_effect,
        cd.skill_name,
        cd.trait_name
      FROM cards c
      INNER JOIN card_details cd ON c.id = cd.card_id
      WHERE cd.skill_effect IS NOT NULL OR cd.trait_effect IS NOT NULL
      ORDER BY c.id
    `;

    const result = await this.db(query);

    return result.map((row: any) => ({
      id: row.id,
      cardName: row.card_name,
      characterName: row.character_name,
      rarity: row.rarity,
      limited: row.limited,
      styleType: row.style_type,
      detail: {
        id: row.detail_id,
        cardId: row.detail_card_id,
        skillEffect: row.skill_effect,
        traitEffect: row.trait_effect,
        skillName: row.skill_name,
        traitName: row.trait_name,
      },
    }));
  }
}
