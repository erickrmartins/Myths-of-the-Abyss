/**
 * Pure structural contracts for Dicionário do Abismo (Help, Codex, Combat,
 * Economy/Progression, Alphabetical Glossary, and Mythology & References).
 * Must remain strictly pure under src/core/ (zero React/DOM/storage imports).
 */
export type DictionarySectionId =
  | 'HOW_TO_PLAY'
  | 'CODEX'
  | 'ACHIEVEMENTS'
  | 'ALTAR'
  | 'COMBAT_SYSTEM'
  | 'PROGRESSION'
  | 'GLOSSARY'
  | 'MYTHOLOGY';

export type CodexSubTabId =
  | 'MYTHS'
  | 'BESTIARY'
  | 'EVENTS'
  | 'ARCHIVE'
  | 'SYSTEMS'
  | 'CHRONICLE';

export interface DictionaryCrossLink {
  label: string;
  section: DictionarySectionId;
  entryId?: string;
  codexTab?: CodexSubTabId;
}

export interface DictionaryTable {
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}

export interface DictionaryContentBlock {
  heading?: string;
  body?: string;
  bullets?: readonly string[];
  highlight?: string;
  table?: DictionaryTable;
}

export interface DictionaryArticle {
  id: string;
  section: Extract<
    DictionarySectionId,
    'HOW_TO_PLAY' | 'COMBAT_SYSTEM' | 'PROGRESSION' | 'MYTHOLOGY'
  >;
  subtitle: string;
  title: string;
  summary: string;
  tags?: readonly string[];
  blocks: readonly DictionaryContentBlock[];
  relatedLinks?: readonly DictionaryCrossLink[];
}

export interface GlossaryEntry {
  id: string;
  term: string;
  category: 'Combate' | 'Atributos & Status' | 'Cartas' | 'Exploração' | 'Progressão';
  shortDefinition: string;
  details: string;
  relatedLink?: DictionaryCrossLink;
}

export interface BossGuideEntry {
  enemyId: string;
  mythOriginNote: string;
  combatParticularities: readonly string[];
  suggestedStrategies: readonly string[];
}

export interface DictionaryCatalog {
  articles: readonly DictionaryArticle[];
  glossary: readonly GlossaryEntry[];
  bossGuides: Record<string, BossGuideEntry>;
}
