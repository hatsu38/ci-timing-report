import type { Language } from '../types'
import type { TranslationParams, TranslationTable } from './translator'
import { en } from './en'
import { ja } from './ja'

export type { TranslationParams, TranslationTable, Translator } from './translator'

const tables: Record<Language, TranslationTable> = { en, ja }

export function translate(
  language: Language,
  key: keyof TranslationTable,
  params?: TranslationParams,
): string {
  const table = tables[language] ?? en
  const fn = table[key]
  return fn(params)
}
