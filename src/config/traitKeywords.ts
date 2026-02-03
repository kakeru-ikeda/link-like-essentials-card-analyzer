/**
 * 特性効果抽出用キーワード定義
 */

/**
 * ハートコレクト検出パターン
 */
export const HEART_COLLECT_PATTERNS = [
  'ハートコレクト',
  'ハートを[0-9]+個回収したとき',
  'ハートを[0-9]+個回収した時',
  'ハートを[0-9]+個回収する',
  'ハートを[0-9]+個回収し',
  'ハートを[0-9]+個獲得したとき',
];

/**
 * アンドロー検出パターン
 */
export const UN_DRAW_PATTERNS = ['ドローされない', 'ドローされず'];

/**
 * ハートコレクト検出用SQL WHERE句生成
 */
export function buildHeartCollectWhereClause(columnName: string): string {
  return HEART_COLLECT_PATTERNS.map((pattern) => `${columnName} ~ '${pattern}'`).join(' OR\n    ');
}

/**
 * アンドロー検出用SQL WHERE句生成
 */
export function buildUnDrawWhereClause(columnName: string): string {
  return UN_DRAW_PATTERNS.map((pattern) => `${columnName} ~ '${pattern}'`).join(' OR\n    ');
}
