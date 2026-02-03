-- ================================================
-- Migration: 特性効果分析テーブル作成
-- ================================================
-- 既存の分析テーブルを削除して新設計のテーブルを作成
-- 後方互換性なし

-- 既存テーブル削除
DROP TABLE IF EXISTS card_effect_analyses CASCADE;
DROP TABLE IF EXISTS accessory_effect_analyses CASCADE;

-- ================================================
-- ハートコレクト効果分析テーブル
-- ================================================
CREATE TABLE heart_collect_analyses (
  id SERIAL PRIMARY KEY,
  
  -- リレーション（どちらか一方のみ）
  card_id INTEGER REFERENCES cards(id) ON DELETE CASCADE,
  accessory_id INTEGER REFERENCES card_accessories(id) ON DELETE CASCADE,
  
  -- セクション別発動条件（true = 発動可能）
  section_1 BOOLEAN NOT NULL DEFAULT false,
  section_2 BOOLEAN NOT NULL DEFAULT false,
  section_3 BOOLEAN NOT NULL DEFAULT false,
  section_4 BOOLEAN NOT NULL DEFAULT false,
  section_5 BOOLEAN NOT NULL DEFAULT false,
  section_fever BOOLEAN NOT NULL DEFAULT false,
  
  -- 発動条件の詳細（AI分析結果をJSON保存）
  condition_detail JSONB,
  
  -- メタデータ
  analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- 制約: カードかアクセサリーのどちらか一方のみ
  CONSTRAINT chk_heart_collect_single_reference CHECK (
    (card_id IS NOT NULL AND accessory_id IS NULL) OR
    (card_id IS NULL AND accessory_id IS NOT NULL)
  ),
  
  -- ユニーク制約
  UNIQUE(card_id),
  UNIQUE(accessory_id)
);

-- インデックス
CREATE INDEX idx_heart_collect_card 
  ON heart_collect_analyses(card_id) 
  WHERE card_id IS NOT NULL;
  
CREATE INDEX idx_heart_collect_accessory 
  ON heart_collect_analyses(accessory_id) 
  WHERE accessory_id IS NOT NULL;

-- セクション別検索用インデックス
CREATE INDEX idx_heart_collect_section_1 
  ON heart_collect_analyses(section_1) 
  WHERE section_1 = true;

CREATE INDEX idx_heart_collect_section_2 
  ON heart_collect_analyses(section_2) 
  WHERE section_2 = true;

CREATE INDEX idx_heart_collect_section_3 
  ON heart_collect_analyses(section_3) 
  WHERE section_3 = true;

CREATE INDEX idx_heart_collect_section_4 
  ON heart_collect_analyses(section_4) 
  WHERE section_4 = true;

CREATE INDEX idx_heart_collect_section_5 
  ON heart_collect_analyses(section_5) 
  WHERE section_5 = true;

CREATE INDEX idx_heart_collect_section_fever 
  ON heart_collect_analyses(section_fever) 
  WHERE section_fever = true;

-- JSONB検索用インデックス
CREATE INDEX idx_heart_collect_condition_detail 
  ON heart_collect_analyses USING GIN(condition_detail);

-- ================================================
-- アンドロー効果分析テーブル
-- ================================================
CREATE TABLE un_draw_analyses (
  id SERIAL PRIMARY KEY,
  
  -- リレーション（どちらか一方のみ）
  card_id INTEGER REFERENCES cards(id) ON DELETE CASCADE,
  accessory_id INTEGER REFERENCES card_accessories(id) ON DELETE CASCADE,
  
  -- セクション別発動条件（true = 発動可能）
  section_1 BOOLEAN NOT NULL DEFAULT false,
  section_2 BOOLEAN NOT NULL DEFAULT false,
  section_3 BOOLEAN NOT NULL DEFAULT false,
  section_4 BOOLEAN NOT NULL DEFAULT false,
  section_5 BOOLEAN NOT NULL DEFAULT false,
  section_fever BOOLEAN NOT NULL DEFAULT false,
  
  -- 発動条件の詳細（AI分析結果をJSON保存）
  condition_detail JSONB,
  
  -- メタデータ
  analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- 制約: カードかアクセサリーのどちらか一方のみ
  CONSTRAINT chk_un_draw_single_reference CHECK (
    (card_id IS NOT NULL AND accessory_id IS NULL) OR
    (card_id IS NULL AND accessory_id IS NOT NULL)
  ),
  
  -- ユニーク制約
  UNIQUE(card_id),
  UNIQUE(accessory_id)
);

-- インデックス
CREATE INDEX idx_un_draw_card 
  ON un_draw_analyses(card_id) 
  WHERE card_id IS NOT NULL;
  
CREATE INDEX idx_un_draw_accessory 
  ON un_draw_analyses(accessory_id) 
  WHERE accessory_id IS NOT NULL;

-- セクション別検索用インデックス
CREATE INDEX idx_un_draw_section_1 
  ON un_draw_analyses(section_1) 
  WHERE section_1 = true;

CREATE INDEX idx_un_draw_section_2 
  ON un_draw_analyses(section_2) 
  WHERE section_2 = true;

CREATE INDEX idx_un_draw_section_3 
  ON un_draw_analyses(section_3) 
  WHERE section_3 = true;

CREATE INDEX idx_un_draw_section_4 
  ON un_draw_analyses(section_4) 
  WHERE section_4 = true;

CREATE INDEX idx_un_draw_section_5 
  ON un_draw_analyses(section_5) 
  WHERE section_5 = true;

CREATE INDEX idx_un_draw_section_fever 
  ON un_draw_analyses(section_fever) 
  WHERE section_fever = true;

-- JSONB検索用インデックス
CREATE INDEX idx_un_draw_condition_detail 
  ON un_draw_analyses USING GIN(condition_detail);

-- ================================================
-- コメント追加
-- ================================================
COMMENT ON TABLE heart_collect_analyses IS 'ハートコレクト効果のセクション別発動条件分析結果';
COMMENT ON TABLE un_draw_analyses IS 'アンドロー効果のセクション別発動条件分析結果';

COMMENT ON COLUMN heart_collect_analyses.condition_detail IS 'AI分析による詳細条件（JSON形式）';
COMMENT ON COLUMN un_draw_analyses.condition_detail IS 'AI分析による詳細条件（JSON形式）';
