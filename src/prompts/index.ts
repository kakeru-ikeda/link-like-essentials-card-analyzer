import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import {
  SKILL_EFFECT_KEYWORDS,
  SKILL_EFFECT_DESCRIPTIONS,
} from '../config/skillEffects.js';
import {
  TRAIT_EFFECT_KEYWORDS,
  TRAIT_EFFECT_DESCRIPTIONS,
} from '../config/traitEffects.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load system prompt template
 */
export const loadSystemPrompt = (): string => {
  const templatePath = join(__dirname, 'system-prompt.md');
  let template = readFileSync(templatePath, 'utf-8');

  // Replace SKILL_EFFECT_KEYWORDS placeholder
  const skillKeywordsJson = JSON.stringify(SKILL_EFFECT_KEYWORDS, null, 2);
  template = template.replace('{{SKILL_EFFECT_KEYWORDS}}', skillKeywordsJson);

  // Replace TRAIT_EFFECT_KEYWORDS placeholder
  const traitKeywordsJson = JSON.stringify(TRAIT_EFFECT_KEYWORDS, null, 2);
  template = template.replace('{{TRAIT_EFFECT_KEYWORDS}}', traitKeywordsJson);

  return template;
};

/**
 * Create user prompt for analysis
 */
export const createAnalysisPrompt = (
  skillEffect: string | null,
  traitEffect: string | null
): string => {
  const parts: string[] = [];

  if (skillEffect) {
    parts.push(`【スキル効果】\n${skillEffect}`);
  }

  if (traitEffect) {
    parts.push(`【特性効果】\n${traitEffect}`);
  }

  if (parts.length === 0) {
    throw new Error('No effect text provided');
  }

  return parts.join('\n\n');
};
