# Migration SQL for Card Effect Analysis Tables

Run this SQL in your Neon database to create the required tables.

## card_effect_analyses

```sql
CREATE TABLE IF NOT EXISTS card_effect_analyses (
  id SERIAL PRIMARY KEY,
  card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  
  -- スキル効果の分析結果（JSON配列）
  skill_effect_types JSONB DEFAULT '[]',
  
  -- 特性効果の分析結果（JSON配列）
  trait_effect_types JSONB DEFAULT '[]',
  
  -- セクション別有効性マトリックス
  section_availability JSONB DEFAULT '{}',
  
  -- 分析メタデータ
  analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  analysis_version VARCHAR(20) DEFAULT '1.0.0',
  raw_response JSONB,
  
  UNIQUE(card_id)
);

CREATE INDEX idx_card_effect_analyses_card_id ON card_effect_analyses(card_id);
CREATE INDEX idx_card_effect_analyses_skill_types ON card_effect_analyses USING GIN(skill_effect_types);
CREATE INDEX idx_card_effect_analyses_trait_types ON card_effect_analyses USING GIN(trait_effect_types);
```

## accessory_effect_analyses

```sql
CREATE TABLE IF NOT EXISTS accessory_effect_analyses (
  id SERIAL PRIMARY KEY,
  accessory_id INTEGER NOT NULL REFERENCES card_accessories(id) ON DELETE CASCADE,
  
  -- スキル効果の分析結果（JSON配列）
  skill_effect_types JSONB DEFAULT '[]',
  
  -- 特性効果の分析結果（JSON配列）
  trait_effect_types JSONB DEFAULT '[]',
  
  -- セクション別有効性マトリックス
  section_availability JSONB DEFAULT '{}',
  
  -- 分析メタデータ
  analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  analysis_version VARCHAR(20) DEFAULT '1.0.0',
  raw_response JSONB,
  
  UNIQUE(accessory_id)
);

CREATE INDEX idx_accessory_effect_analyses_accessory_id ON accessory_effect_analyses(accessory_id);
CREATE INDEX idx_accessory_effect_analyses_skill_types ON accessory_effect_analyses USING GIN(skill_effect_types);
CREATE INDEX idx_accessory_effect_analyses_trait_types ON accessory_effect_analyses USING GIN(trait_effect_types);
```
