import { getDb } from '../config/database.js';
import { Accessory } from '../models/accessory.js';
import { logger } from '../utils/logger.js';

/**
 * Accessory Repository
 */
export class AccessoryRepository {
  private db = getDb();

  /**
   * Get accessory by ID
   */
  async getAccessoryById(id: number): Promise<Accessory | null> {
    const query = `
      SELECT 
        id,
        card_id,
        parent_type,
        name,
        ap,
        effect,
        trait_name,
        trait_effect,
        display_order
      FROM card_accessories
      WHERE id = $1
    `;

    const result = await this.db(query, [id]);

    if (result.length === 0) {
      return null;
    }

    const row = result[0];

    return {
      id: row.id,
      cardId: row.card_id,
      parentType: row.parent_type,
      name: row.name,
      ap: row.ap,
      effect: row.effect,
      traitName: row.trait_name,
      traitEffect: row.trait_effect,
      displayOrder: row.display_order,
    };
  }

  /**
   * Get unanalyzed accessories
   */
  async getUnanalyzedAccessories(limit: number = 10): Promise<Accessory[]> {
    const query = `
      SELECT 
        ca.id,
        ca.card_id,
        ca.parent_type,
        ca.name,
        ca.ap,
        ca.effect,
        ca.trait_name,
        ca.trait_effect,
        ca.display_order
      FROM card_accessories ca
      LEFT JOIN accessory_effect_analyses aea ON ca.id = aea.accessory_id
      WHERE aea.id IS NULL
        AND (ca.effect IS NOT NULL OR ca.trait_effect IS NOT NULL)
      ORDER BY ca.id
      LIMIT $1
    `;

    const result = await this.db(query, [limit]);

    return result.map((row: any) => ({
      id: row.id,
      cardId: row.card_id,
      parentType: row.parent_type,
      name: row.name,
      ap: row.ap,
      effect: row.effect,
      traitName: row.trait_name,
      traitEffect: row.trait_effect,
      displayOrder: row.display_order,
    }));
  }

  /**
   * Get all accessories
   */
  async getAllAccessories(): Promise<Accessory[]> {
    const query = `
      SELECT 
        id,
        card_id,
        parent_type,
        name,
        ap,
        effect,
        trait_name,
        trait_effect,
        display_order
      FROM card_accessories
      WHERE effect IS NOT NULL OR trait_effect IS NOT NULL
      ORDER BY id
    `;

    const result = await this.db(query);

    return result.map((row: any) => ({
      id: row.id,
      cardId: row.card_id,
      parentType: row.parent_type,
      name: row.name,
      ap: row.ap,
      effect: row.effect,
      traitName: row.trait_name,
      traitEffect: row.trait_effect,
      displayOrder: row.display_order,
    }));
  }
}
