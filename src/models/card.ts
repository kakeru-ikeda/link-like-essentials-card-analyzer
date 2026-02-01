/**
 * カード基本情報
 */
export interface Card {
  id: number;
  cardName: string;
  characterName: string;
  rarity: string | null;
  limited: string | null;
  styleType: string | null;
}

/**
 * カード詳細情報
 */
export interface CardDetail {
  id: number;
  cardId: number;
  skillEffect: string | null;
  traitEffect: string | null;
  skillName: string | null;
  traitName: string | null;
}

/**
 * カード + 詳細
 */
export interface CardWithDetail extends Card {
  detail: CardDetail | null;
}
