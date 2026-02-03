import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * ハートコレクト分析用システムプロンプト
 */
export function getHeartCollectPrompt(): string {
  const promptPath = join(__dirname, 'heart-collect-prompt.md');
  return readFileSync(promptPath, 'utf-8');
}

/**
 * アンドロー分析用システムプロンプト
 */
export function getUnDrawPrompt(): string {
  const promptPath = join(__dirname, 'un-draw-prompt.md');
  return readFileSync(promptPath, 'utf-8');
}
/**
 * Create user prompt for analysis
 */
