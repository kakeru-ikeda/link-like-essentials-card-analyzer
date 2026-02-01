import { SkillEffectType, TraitEffectType } from './enums.js';

/**
 * セクション種別
 */
export type SectionType = '1' | '2' | '3' | '4' | '5' | 'fever';

/**
 * トリガータイミング
 */
export type TriggerTiming =
  | 'DRAW' // ドロー時
  | 'SKILL_USE' // スキル使用時
  | 'HEART_COLLECT' // ハート回収時
  | 'SECTION_START' // セクション開始時
  | 'SECTION_CHANGE' // セクション変更時
  | 'ALWAYS'; // 常時

/**
 * 効果持続期間
 */
export type EffectDuration =
  | 'INSTANT' // 即座
  | 'SECTION' // このセクション中
  | 'STAGE' // このステージ中
  | 'NEXT_USE' // 次に使用する時
  | 'PERMANENT'; // 永続

/**
 * 条件演算子
 */
export type ConditionOperator = '>=' | '<=' | '=' | '>' | '<';

/**
 * 数値条件タイプ
 */
export type NumericConditionType =
  | 'DECK_COUNT'
  | 'HEART_COUNT'
  | 'MENTAL_VALUE'
  | 'MOOD_VALUE';

/**
 * テキスト条件タイプ
 */
export type TextConditionType = 'CHARACTER_NAME' | 'SKILL_TYPE' | 'CARD_TYPE';

/**
 * 数値条件
 */
export interface NumericCondition {
  type: NumericConditionType;
  operator: ConditionOperator;
  value: number;
}

/**
 * テキスト条件
 */
export interface TextCondition {
  type: TextConditionType;
  values: string[];
  exclude: boolean; // true = 除外条件
}

/**
 * トリガー条件（完全固定化）
 */
export interface TriggerCondition {
  /** トリガーのタイミング */
  timing: TriggerTiming;

  /** 有効セクション（空配列 = 全セクション） */
  validSections: SectionType[];

  /** フィーバー除外フラグ */
  excludeFever: boolean;

  /** 数値条件（オプション） */
  numericCondition?: NumericCondition;

  /** テキスト条件（オプション） */
  textCondition?: TextCondition;

  /** 手札条件（オプション） */
  requireInHand?: boolean;
}

/**
 * 効果対象
 */
export interface EffectTarget {
  type: 'SKILL' | 'CHARACTER' | 'CARD_TYPE';
  names: string[];
}

/**
 * 効果単位
 */
export type EffectUnit =
  | 'BEAT_HEART_MULTIPLIER'
  | 'PERCENT'
  | 'FLAT'
  | 'CARDS'
  | 'AP';

/**
 * 効果詳細（完全固定化）
 */
export interface EffectDetail {
  /** 効果種別 */
  effectType: SkillEffectType | TraitEffectType;

  /** トリガー条件のインデックス */
  triggerIndex: number;

  /** 効果値（数値） */
  value: number;

  /** 単位 */
  unit: EffectUnit;

  /** 持続期間 */
  duration: EffectDuration;

  /** 対象（オプション） */
  target?: EffectTarget;
}

/**
 * 分析結果（完全固定化スキーマ）
 */
export interface CardEffectAnalysisResult {
  /** スキル効果種別一覧 */
  skillEffectTypes: SkillEffectType[];

  /** 特性効果種別一覧 */
  traitEffectTypes: TraitEffectType[];

  /** セクション別有効性 */
  sectionAvailability: Record<SectionType, boolean>;

  /** トリガー条件配列 */
  triggers: TriggerCondition[];

  /** 効果詳細配列 */
  effects: EffectDetail[];

  /** 判定不可の効果テキスト */
  unknownEffects: string[];

  /** 分析理由（人間向け） */
  reasoning: string;
}
