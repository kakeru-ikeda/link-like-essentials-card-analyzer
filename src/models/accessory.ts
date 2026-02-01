/**
 * アクセサリーカード情報
 */
export interface Accessory {
  id: number;
  cardId: number;
  parentType: string;
  name: string;
  ap: string | null;
  effect: string | null;
  traitName: string | null;
  traitEffect: string | null;
  displayOrder: number;
}
