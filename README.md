# Link-Like Essentials Card Analyzer

AI-powered card effect analyzer using Amazon Bedrock (Claude Haiku 4.5)

## 概要

カードゲーム「Link-Like!」のカードおよびアクセサリーカードの効果テキストを自動分析し、
TraitEffectType / SkillEffectType を判定してデータベースに保存します。

## 技術スタック

- **言語**: TypeScript 5.x
- **ランタイム**: Node.js 20+
- **AI**: Amazon Bedrock (Claude 3.5 Haiku)
- **データベース**: Neon PostgreSQL
- **CLI**: Commander.js
- **バリデーション**: Zod
- **ロギング**: Pino

## セットアップ

```bash
# 依存関係インストール
npm install

# 環境変数設定
cp .env.example .env
# .env を編集してください

# ビルド
npm run build
```

## 使い方

```bash
# 全カード分析
npm run analyze:all

# カードのみ分析
npm run analyze:cards

# アクセサリーのみ分析
npm run analyze:accessories

# ドライラン（DB保存なし）
npm run dev -- analyze --dry-run

# 特定カードのみ
npm run dev -- analyze --card-id 123

# 再分析（既存結果を上書き）
npm run dev -- analyze --force
```

## データベーススキーマ

### card_effect_analyses

カード分析結果を保存

### accessory_effect_analyses

アクセサリー分析結果を保存

## プロジェクト構造

```
src/
├── index.ts                     # CLIエントリーポイント
├── config/                      # 設定ファイル
│   ├── database.ts
│   ├── bedrock.ts
│   ├── skillEffects.ts
│   └── traitEffects.ts
├── models/                      # 型定義
│   ├── enums.ts
│   ├── analysis-schema.ts
│   └── card.ts
├── prompts/                     # AIプロンプト
│   ├── system-prompt.md
│   └── index.ts
├── repositories/                # DB操作
│   ├── card.repository.ts
│   ├── accessory.repository.ts
│   └── analysis.repository.ts
├── services/                    # ビジネスロジック
│   ├── bedrock.service.ts
│   ├── analyzer.service.ts
│   └── batch.service.ts
└── utils/                       # ユーティリティ
    ├── logger.ts
    └── retry.ts
```

## ライセンス

MIT
