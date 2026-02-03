# 特性効果分析システム 再設計仕様書

## 概要

カード・アクセサリーカードの**特性効果**の中から、**ハートコレクト**と**アンドロー**の2種類に絞り込み、セクション別発動条件をAI分析するシステム。

## 対象範囲

### 分析対象

- ✅ カードの特性効果
- ✅ アクセサリーカードの特性効果
- ❌ スキル効果（完全に対象外）

### フォーカス効果タイプ

#### 1. ハートコレクト (HEART_COLLECT)

ハートコレクト時にハートキャプチャするカード

**抽出キーワード:**

- `ハートコレクト`
- `ハートを{数値}個回収したとき`
- `ハートを{数値}個回収した時`
- `ハートを{数値}個回収する`
- `ハートを{数値}個回収し`
- `ハートを{数値}個獲得したとき`

#### 2. アンドロー (UN_DRAW)

ドローされなくなる条件を持つカード

**抽出キーワード:**

- `ドローされない`
- `ドローされず`

---

## データベース設計

### テーブル設計

#### heart_collect_analyses (ハートコレクト効果分析)

```sql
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
  CONSTRAINT chk_single_reference CHECK (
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

-- セクション別検索用
CREATE INDEX idx_heart_collect_section_1
  ON heart_collect_analyses(section_1)
  WHERE section_1 = true;

CREATE INDEX idx_heart_collect_section_fever
  ON heart_collect_analyses(section_fever)
  WHERE section_fever = true;
```

#### un_draw_analyses (アンドロー効果分析)

```sql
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

  -- 制約
  CONSTRAINT chk_single_reference CHECK (
    (card_id IS NOT NULL AND accessory_id IS NULL) OR
    (card_id IS NULL AND accessory_id IS NOT NULL)
  ),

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

CREATE INDEX idx_un_draw_section_1
  ON un_draw_analyses(section_1)
  WHERE section_1 = true;

CREATE INDEX idx_un_draw_section_fever
  ON un_draw_analyses(section_fever)
  WHERE section_fever = true;
```

---

## condition_detail JSONスキーマ

```typescript
interface ConditionDetail {
  // 元の特性テキスト
  originalText: string;

  // セクション別の詳細条件
  sectionConditions: {
    section: "1" | "2" | "3" | "4" | "5" | "fever";
    available: boolean;
    reason: string; // AIによる判定理由（例: "セクション1～3で発動"）
  }[];

  // 追加条件（あれば）
  additionalConditions?: string[];

  // AIの分析コメント
  reasoning: string;
}
```

### JSON例

```json
{
  "originalText": "ハートを3個回収したとき、1～3セクション目でハート+10",
  "sectionConditions": [
    {
      "section": "1",
      "available": true,
      "reason": "1～3セクション目で発動"
    },
    {
      "section": "2",
      "available": true,
      "reason": "1～3セクション目で発動"
    },
    {
      "section": "3",
      "available": true,
      "reason": "1～3セクション目で発動"
    },
    {
      "section": "4",
      "available": false,
      "reason": "4セクション目は対象外"
    },
    {
      "section": "5",
      "available": false,
      "reason": "5セクション目は対象外"
    },
    {
      "section": "fever",
      "available": false,
      "reason": "フィーバーは対象外"
    }
  ],
  "additionalConditions": ["ハートを3個回収"],
  "reasoning": "1～3セクション目限定のハートコレクト効果"
}
```

---

## 対象レコード抽出SQL

### ハートコレクト対象カード抽出

```sql
-- カードからハートコレクト対象を抽出
SELECT
  c.id AS card_id,
  c.card_name,
  c.character_name,
  cd.trait_name,
  cd.trait_effect
FROM cards c
INNER JOIN card_details cd ON c.id = cd.card_id
WHERE cd.trait_effect IS NOT NULL
  AND (
    cd.trait_effect ~ 'ハートコレクト' OR
    cd.trait_effect ~ 'ハートを[0-9]+個回収したとき' OR
    cd.trait_effect ~ 'ハートを[0-9]+個回収した時' OR
    cd.trait_effect ~ 'ハートを[0-9]+個回収する' OR
    cd.trait_effect ~ 'ハートを[0-9]+個回収し' OR
    cd.trait_effect ~ 'ハートを[0-9]+個獲得したとき'
  );
```

```sql
-- アクセサリーからハートコレクト対象を抽出
SELECT
  a.id AS accessory_id,
  a.name,
  a.trait_name,
  a.trait_effect
FROM card_accessories a
WHERE a.trait_effect IS NOT NULL
  AND (
    a.trait_effect ~ 'ハートコレクト' OR
    a.trait_effect ~ 'ハートを[0-9]+個回収したとき' OR
    a.trait_effect ~ 'ハートを[0-9]+個回収した時' OR
    a.trait_effect ~ 'ハートを[0-9]+個回収する' OR
    a.trait_effect ~ 'ハートを[0-9]+個回収し' OR
    a.trait_effect ~ 'ハートを[0-9]+個獲得したとき'
  );
```

### アンドロー対象カード抽出

```sql
-- カードからアンドロー対象を抽出
SELECT
  c.id AS card_id,
  c.card_name,
  c.character_name,
  cd.trait_name,
  cd.trait_effect
FROM cards c
INNER JOIN card_details cd ON c.id = cd.card_id
WHERE cd.trait_effect IS NOT NULL
  AND (
    cd.trait_effect ~ 'ドローされない' OR
    cd.trait_effect ~ 'ドローされず'
  );
```

```sql
-- アクセサリーからアンドロー対象を抽出
SELECT
  a.id AS accessory_id,
  a.name,
  a.trait_name,
  a.trait_effect
FROM card_accessories a
WHERE a.trait_effect IS NOT NULL
  AND (
    a.trait_effect ~ 'ドローされない' OR
    a.trait_effect ~ 'ドローされず'
  );
```

---

## TypeScript型定義

```typescript
/**
 * セクション種別
 */
export type SectionType = "1" | "2" | "3" | "4" | "5" | "fever";

/**
 * 効果タイプ（分析対象）
 */
export enum TraitAnalysisType {
  HEART_COLLECT = "HEART_COLLECT",
  UN_DRAW = "UN_DRAW",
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
 * ハートコレクト分析結果
 */
export interface HeartCollectAnalysis {
  id: number;
  cardId?: number;
  accessoryId?: number;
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
 * アンドロー分析結果
 */
export interface UnDrawAnalysis {
  id: number;
  cardId?: number;
  accessoryId?: number;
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
```

---

## 処理フロー

### 1. 対象レコード抽出

```
┌─────────────────────┐
│ cards テーブル      │
│ card_details        │
└──────────┬──────────┘
           │
           │ SQL WHERE句でフィルタリング
           │ (正規表現マッチング)
           ▼
┌─────────────────────┐
│ ハートコレクト      │
│ 対象レコードのみ    │
└─────────────────────┘

┌─────────────────────┐
│ card_accessories    │
└──────────┬──────────┘
           │
           │ SQL WHERE句でフィルタリング
           ▼
┌─────────────────────┐
│ アンドロー          │
│ 対象レコードのみ    │
└─────────────────────┘
```

### 2. AI分析

```
抽出されたレコード
    │
    ├─ 特性テキスト
    ├─ カード名
    └─ キャラクター名
    │
    ▼
┌─────────────────────────┐
│ Amazon Bedrock          │
│ (Claude 3.5 Haiku)      │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ セクション別発動条件    │
│ ・section_1: true/false │
│ ・section_2: true/false │
│ ・section_3: true/false │
│ ・section_4: true/false │
│ ・section_5: true/false │
│ ・section_fever: t/f    │
│                         │
│ condition_detail JSON   │
└─────────────────────────┘
```

### 3. データベース保存

```
AI分析結果
    │
    ▼
┌─────────────────────────────┐
│ heart_collect_analyses      │
│ または                      │
│ un_draw_analyses            │
└─────────────────────────────┘
```

---

## CLI コマンド設計

```bash
# ハートコレクト分析実行
npm run analyze:heart-collect

# アンドロー分析実行
npm run analyze:un-draw

# 両方実行
npm run analyze:all

# 強制再分析
npm run analyze:heart-collect -- --force

# ドライラン（DB保存なし）
npm run analyze:heart-collect -- --dry-run

# 特定カードのみ
npm run dev -- analyze heart-collect --card-id 123
npm run dev -- analyze un-draw --accessory-id 456
```

---

## プロンプト設計

### システムプロンプト（ハートコレクト）

```
あなたはカードゲーム「Link-Like!」の特性効果を分析する専門家です。

【タスク】
ハートコレクト効果のセクション別発動条件を分析してください。

【セクション】
- セクション1～5: 通常のステージ進行
- フィーバー: 特殊セクション

【出力形式】
JSONで以下の形式で回答してください：

{
  "sectionAvailability": {
    "1": true/false,
    "2": true/false,
    "3": true/false,
    "4": true/false,
    "5": true/false,
    "fever": true/false
  },
  "conditionDetail": {
    "originalText": "元の特性テキスト",
    "sectionConditions": [
      {
        "section": "1",
        "available": true,
        "reason": "判定理由"
      }
      // ... 全6セクション分
    ],
    "additionalConditions": ["その他の条件"],
    "reasoning": "全体的な分析コメント"
  }
}
```

### システムプロンプト（アンドロー）

```
あなたはカードゲーム「Link-Like!」の特性効果を分析する専門家です。

【タスク】
アンドロー効果（ドローされない条件）のセクション別発動条件を分析してください。

【セクション】
- セクション1～5: 通常のステージ進行
- フィーバー: 特殊セクション

【出力形式】
（ハートコレクトと同様のJSON形式）
```

---

## マイグレーション手順

### 既存テーブルの削除

```sql
-- 既存分析テーブルを削除
DROP TABLE IF EXISTS card_effect_analyses CASCADE;
DROP TABLE IF EXISTS accessory_effect_analyses CASCADE;
```

### 新テーブルの作成

```sql
-- 上記DDLを実行
-- heart_collect_analyses
-- un_draw_analyses
```

---

## ディレクトリ構造（変更後）

```
src/
├── index.ts                          # CLIエントリーポイント
├── config/
│   ├── database.ts
│   ├── bedrock.ts
│   └── traitKeywords.ts              # NEW: 抽出キーワード定義
├── models/
│   ├── trait-analysis.ts             # NEW: 特性分析型定義
│   └── enums.ts                      # 簡素化
├── prompts/
│   ├── heart-collect-prompt.ts       # NEW: ハートコレクト用
│   └── un-draw-prompt.ts             # NEW: アンドロー用
├── repositories/
│   ├── heart-collect.repository.ts   # NEW
│   ├── un-draw.repository.ts         # NEW
│   └── target-card.repository.ts     # NEW: 対象カード抽出
├── services/
│   ├── bedrock.service.ts
│   ├── heart-collect-analyzer.ts     # NEW
│   ├── un-draw-analyzer.ts           # NEW
│   └── batch.service.ts              # 更新
└── utils/
    ├── logger.ts
    └── retry.ts
```

---

## 実装優先順位

1. ✅ **データベース設計確定** ← 現在ここ
2. 🔲 マイグレーションSQL作成・実行
3. 🔲 TypeScript型定義作成
4. 🔲 対象カード抽出Repository実装
5. 🔲 AI分析Service実装
6. 🔲 分析結果保存Repository実装
7. 🔲 バッチ処理・CLI実装
8. 🔲 テスト・検証

---

## 注意事項

- 既存の分析結果は**完全削除**（後方互換性なし）
- スキル効果は今後も分析対象外
- 将来的に特性効果タイプを追加する場合は、新テーブルを追加
