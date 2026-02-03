/**
 * セクション種別
 */
export type SectionType = '1' | '2' | '3' | '4' | '5' | 'fever';

/**
 * 効果タイプ（分析対象）
 */
export enum TraitAnalysisType {
  HEART_COLLECT = 'HEART_COLLECT',
  UN_DRAW = 'UN_DRAW',
}

/**
 * セクション別条件詳細
 */
export interface SectionCondition {
  section: SectionType;
  available: boolean;
  reason: string;
}

/**
 * 発動条件詳細（JSONB保存データ）
 */
export interface ConditionDetail {
  originalText: string;
  sectionConditions: SectionCondition[];
  additionalConditions?: string[];
  reasoning: string;
}

/**
 * ハートコレクト分析結果（DBレコード）
 */
export interface HeartCollectAnalysis {
  id: number;
  cardId: number | null;
  accessoryId: number | null;
  section1: boolean;
  section2: boolean;
  section3: boolean;
  section4: boolean;
  section5: boolean;
  sectionFever: boolean;
  conditionDetail: ConditionDetail;
  analyzedAt: Date;
}

/**
 * アンドロー分析結果（DBレコード）
 */
export interface UnDrawAnalysis {
  id: number;
  cardId: number | null;
  accessoryId: number | null;
  section1: boolean;
  section2: boolean;
  section3: boolean;
  section4: boolean;
  section5: boolean;
  sectionFever: boolean;
  conditionDetail: ConditionDetail;
  analyzedAt: Date;
}

/**
 * AI分析リクエスト
 */
export interface TraitAnalysisRequest {
  traitEffectText: string;
  traitName: string;
  cardName?: string;
  characterName?: string;
  analysisType: TraitAnalysisType;
}

/**
 * AI分析レスポンス
 */
export interface TraitAnalysisResponse {
  sectionAvailability: Record<SectionType, boolean>;
  conditionDetail: ConditionDetail;
}

/**
 * 分析対象カード情報
 */
export interface TargetCard {
  cardId: number;
  cardName: string;
  characterName: string;
  traitName: string | null;
  traitEffect: string | null;
}

/**
 * 分析対象アクセサリー情報
 */
export interface TargetAccessory {
  accessoryId: number;
  name: string;
  traitName: string | null;
  traitEffect: string | null;
}

/**
 * セクション別有効性マップ
 */
export type SectionAvailabilityMap = Record<SectionType, boolean>;
