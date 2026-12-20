import type { CurrencyCode, LanguageCode, NavSection } from '../types/garage';

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; rateFromUsd: number; label: string }> = {
  USD: { symbol: '$', rateFromUsd: 1, label: 'USD — US Dollar' },
  RWF: { symbol: 'RWF ', rateFromUsd: 1380, label: 'RWF — Rwandan Franc' },
  KES: { symbol: 'KES ', rateFromUsd: 129, label: 'KES — Kenyan Shilling' },
  UGX: { symbol: 'UGX ', rateFromUsd: 3700, label: 'UGX — Ugandan Shilling' },
  EUR: { symbol: '€', rateFromUsd: 0.92, label: 'EUR — Euro' },
  GBP: { symbol: '£', rateFromUsd: 0.79, label: 'GBP — British Pound' },
};

export function formatMoney(amountUsd: number, currency: CurrencyCode, compact = false): string {
  const meta = CURRENCY_META[currency];
  const converted = amountUsd * meta.rateFromUsd;
  const zeroDecimals = currency === 'RWF' || currency === 'UGX' || currency === 'KES';
  if (compact && Math.abs(converted) >= 1_000_000) {
    return `${meta.symbol}${(converted / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(converted) >= 10_000) {
    return `${meta.symbol}${(converted / 1_000).toFixed(1)}k`;
  }
  return `${meta.symbol}${converted.toLocaleString(undefined, {
    minimumFractionDigits: zeroDecimals ? 0 : 2,
    maximumFractionDigits: zeroDecimals ? 0 : 2,
  })}`;
}

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  fr: 'Français',
  rw: 'Kinyarwanda',
  sw: 'Kiswahili',
};

export const AI_LANGUAGE_NAME: Record<LanguageCode, string> = {
  en: 'English',
  fr: 'French',
  rw: 'Kinyarwanda',
  sw: 'Swahili',
};

export const NAV_LABELS: Record<LanguageCode, Record<NavSection, string>> = {
  en: {
    dashboard: 'Dashboard',
    garages: 'Garages',
    vehicles: 'Vehicles',
    appointments: 'Appointments',
    diagnostics: 'Diagnostics',
    maintenance: 'Maintenance',
    repairs: 'Repairs',
    parts: 'Spare Parts',
    customers: 'Customers',
    employees: 'Employees',
    finance: 'Finance',
    mobile: 'Mobile Assist',
    fleet: 'Fleet',
    ai: 'AI Assistant',
    training: 'Training',
    reports: 'Reports',
    settings: 'Security & Settings',
  },
  fr: {
    dashboard: 'Tableau de bord',
    garages: 'Garages',
    vehicles: 'Véhicules',
    appointments: 'Rendez-vous',
    diagnostics: 'Diagnostics',
    maintenance: 'Maintenance',
    repairs: 'Réparations',
    parts: 'Pièces détachées',
    customers: 'Clients',
    employees: 'Employés',
    finance: 'Finances',
    mobile: 'Assistance mobile',
    fleet: 'Flotte',
    ai: 'Assistant IA',
    training: 'Formation',
    reports: 'Rapports',
    settings: 'Sécurité et réglages',
  },
  rw: {
    dashboard: 'Incamake',
    garages: 'Amagaraji',
    vehicles: 'Ibinyabiziga',
    appointments: 'Gahunda',
    diagnostics: 'Isuzuma',
    maintenance: 'Kubungabunga',
    repairs: 'Gusana',
    parts: 'Ibice bisimbura',
    customers: 'Abakiriya',
    employees: 'Abakozi',
    finance: 'Imari',
    mobile: 'Ubufasha bwo mu nzira',
    fleet: 'Imidoka z’ibigo',
    ai: 'Umufasha wa AI',
    training: 'Amahugurwa',
    reports: 'Raporo',
    settings: 'Umutekano',
  },
  sw: {
    dashboard: 'Dashibodi',
    garages: 'Gereji',
    vehicles: 'Magari',
    appointments: 'Miadi',
    diagnostics: 'Uchunguzi',
    maintenance: 'Matengenezo',
    repairs: 'Ukarabati',
    parts: 'Vipuri',
    customers: 'Wateja',
    employees: 'Wafanyakazi',
    finance: 'Fedha',
    mobile: 'Msaada Barabarani',
    fleet: 'Kundi la Magari',
    ai: 'Msaidizi wa AI',
    training: 'Mafunzo',
    reports: 'Ripoti',
    settings: 'Usalama & Mipangilio',
  },
};

export const UI_COPY: Record<LanguageCode, { tagline: string; newJob: string; allBranches: string; searchPlaceholder: string }> = {
  en: {
    tagline: 'Keep every vehicle moving.',
    newJob: 'New Job Card',
    allBranches: 'All Global Branches',
    searchPlaceholder: 'Search vehicles, VIN, job cards, parts...',
  },
  fr: {
    tagline: 'Garder chaque véhicule en mouvement.',
    newJob: 'Nouvel ordre de réparation',
    allBranches: 'Toutes les agences',
    searchPlaceholder: 'Rechercher véhicules, VIN, ordres, pièces...',
  },
  rw: {
    tagline: 'Komeza ikinyabiziga cyose kigendera neza.',
    newJob: 'Akazi gashya ko gusana',
    allBranches: 'Amashami yose ku isi',
    searchPlaceholder: 'Shakisha ikinyabiziga, VIN, ibice...',
  },
  sw: {
    tagline: 'Weka kila gari likiendelea.',
    newJob: 'Kadi mpya ya kazi',
    allBranches: 'Matawi yote duniani',
    searchPlaceholder: 'Tafuta magari, VIN, kadi za kazi, vipuri...',
  },
};
