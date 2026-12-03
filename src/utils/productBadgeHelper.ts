export function normalizeProductBadgeText(badges: unknown): string {
  if (!badges) return '';
  if (Array.isArray(badges)) {
    return badges
      .map(b => (typeof b === 'string' ? b.trim() : ''))
      .filter(Boolean)
      .join(', ');
  }
  if (typeof badges === 'string') {
    return badges.trim();
  }
  return '';
}

export function isArchivedProductBadge(badges: unknown): boolean {
  const normalized = normalizeProductBadgeText(badges).toUpperCase();
  if (!normalized) return false;
  return normalized === 'ARCHIVED_SAMPLE' || normalized.split(',').map(s => s.trim()).includes('ARCHIVED_SAMPLE');
}
