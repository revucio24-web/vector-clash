import { FighterLoadout, LanguageCode, ShieldKind, SkinKind } from './types';

export interface ShieldDef {
  id: ShieldKind;
  cost: number;
  maxShieldHp: number;
  blockMitigation: number;
  parryBonusMeter: number;
  color: number;
  rimColor: number;
  shape: 'none' | 'round' | 'kite' | 'hex' | 'prism' | 'crest';
  labelDe: string;
  labelEn: string;
  labelAr: string;
  descDe: string;
  descEn: string;
}

export interface SkinDef {
  id: SkinKind;
  cost: number;
  tintHex: number | null;
  accentHex: number | null;
  emissiveBoost: number;
  labelDe: string;
  labelEn: string;
  labelAr: string;
  descDe: string;
  descEn: string;
}

export const SHIELD_CATALOG: ShieldDef[] = [
  {
    id: 'none',
    cost: 0,
    maxShieldHp: 0,
    blockMitigation: 0,
    parryBonusMeter: 0,
    color: 0x64748b,
    rimColor: 0x94a3b8,
    shape: 'none',
    labelDe: 'Kein Schild',
    labelEn: 'No Shield',
    labelAr: 'بلا درع',
    descDe: 'Puristisch & klassisch ohne Schild.',
    descEn: 'Classic pure style with no shield.',
  },
  {
    id: 'buckler',
    cost: 20,
    maxShieldHp: 22,
    blockMitigation: 0.48,
    parryBonusMeter: 5,
    color: 0x1e293b,
    rimColor: 0x38bdf8,
    shape: 'round',
    labelDe: 'Stahl-Rundschild',
    labelEn: 'Steel Buckler',
    labelAr: 'ترس فولاذي',
    descDe: 'Nur beim Blocken aktiv (22 HP) · Max. 3× pro Kampf.',
    descEn: 'Active on Block only (22 HP) · Max 3 uses per match.',
  },
  {
    id: 'aegis',
    cost: 45,
    maxShieldHp: 28,
    blockMitigation: 0.62,
    parryBonusMeter: 8,
    color: 0x0f172a,
    rimColor: 0x22d3ee,
    shape: 'kite',
    labelDe: 'Vektor-Aegis',
    labelEn: 'Vector Aegis',
    labelAr: 'درع فيكتور',
    descDe: 'Nur beim Blocken (28 HP) · Max. 3× pro Kampf · +8 Parry-Energie.',
    descEn: 'Block-only (28 HP) · Max 3 uses/match · +8 meter per parry.',
  },
  {
    id: 'prism_barrier',
    cost: 75,
    maxShieldHp: 32,
    blockMitigation: 0.68,
    parryBonusMeter: 10,
    color: 0x2e1065,
    rimColor: 0xc084fc,
    shape: 'prism',
    labelDe: 'Prism-Barriere',
    labelEn: 'Prism Barrier',
    labelAr: 'حاجز المنشور',
    descDe: 'Nur beim Blocken (32 HP) · Max. 3× pro Kampf · Kristall-Schutz.',
    descEn: 'Block-only (32 HP) · Max 3 uses/match · Crystalline ward.',
  },
  {
    id: 'storm_buckler',
    cost: 110,
    maxShieldHp: 36,
    blockMitigation: 0.72,
    parryBonusMeter: 12,
    color: 0x082f49,
    rimColor: 0x38f6ff,
    shape: 'crest',
    labelDe: 'Sturm-Schild',
    labelEn: 'Storm Crest',
    labelAr: 'درع العاصفة',
    descDe: 'Nur beim Blocken (36 HP) · Max. 3× pro Kampf · +12 Parry-Energie.',
    descEn: 'Block-only (36 HP) · Max 3 uses/match · +12 meter per parry.',
  },
  {
    id: 'titan',
    cost: 145,
    maxShieldHp: 42,
    blockMitigation: 0.78,
    parryBonusMeter: 13,
    color: 0x451a03,
    rimColor: 0xfacc15,
    shape: 'hex',
    labelDe: 'Gold-Titan-Schild',
    labelEn: 'Titan Hex Shield',
    labelAr: 'درع التيتان',
    descDe: 'Nur beim Blocken (42 HP) · Max. 3× pro Kampf · Starker Block.',
    descEn: 'Block-only (42 HP) · Max 3 uses/match · Heavy guard.',
  },
];

// Fixed original signature colors — every fighter keeps their iconic identity color (no purchasable color skins)
export const SKIN_CATALOG: SkinDef[] = [
  {
    id: 'classic',
    cost: 0,
    tintHex: null,
    accentHex: null,
    emissiveBoost: 0,
    labelDe: 'Original-Farbe',
    labelEn: 'Original Color',
    labelAr: 'اللون الأصلي',
    descDe: 'Feste Original-Farbe des Kämpfers.',
    descEn: 'Fixed signature fighter color.',
  },
];

export function getShieldDef(kind: ShieldKind): ShieldDef {
  return SHIELD_CATALOG.find((s) => s.id === kind) ?? SHIELD_CATALOG[0];
}

export function getSkinDef(kind: SkinKind): SkinDef {
  return SKIN_CATALOG.find((s) => s.id === kind) ?? SKIN_CATALOG[0];
}

export function getShieldLabel(kind: ShieldKind, lang: LanguageCode): string {
  const def = getShieldDef(kind);
  if (lang === 'ar') return def.labelAr;
  if (lang === 'de') return def.labelDe;
  return def.labelEn;
}

export function getSkinLabel(kind: SkinKind, lang: LanguageCode): string {
  const def = getSkinDef(kind);
  if (lang === 'ar') return def.labelAr;
  if (lang === 'de') return def.labelDe;
  return def.labelEn;
}

export function getFairEnemyShield(playerShield: ShieldKind, isCampaign: boolean, stageId: number): ShieldKind {
  if (isCampaign && stageId >= 12) return 'aegis';
  if (playerShield === 'titan' || playerShield === 'storm_buckler') return 'aegis';
  if (playerShield === 'aegis' || playerShield === 'prism_barrier') return 'buckler';
  return 'none';
}

export const EMPTY_LOADOUT: FighterLoadout = {
  shield: 'none',
  skin: 'classic',
};
