export type DynamicGridMaxCols = 2 | 3 | 4 | 6;

const GRID_MAP_2: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2'
};

const GRID_MAP_3: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-3'
};

const GRID_MAP_4: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
};

const GRID_MAP_6: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 sm:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
};

/**
 * Returns static Tailwind responsive grid-cols classes so that when a home page
 * grid section has fewer items than the maximum column count (e.g., 1, 2, or 3 items
 * instead of 4 columns, or 4 categories instead of 6 columns), the available boxes
 * expand to equal widths across 100% of the row.
 */
export function getDynamicGridColsClass(itemCount: number, maxCols: DynamicGridMaxCols = 4): string {
  const safeCount = Math.max(1, itemCount || 1);

  if (maxCols === 2) {
    return safeCount >= 2 ? GRID_MAP_2[2] : GRID_MAP_2[1];
  }
  if (maxCols === 3) {
    return GRID_MAP_3[Math.min(safeCount, 3)];
  }
  if (maxCols === 6) {
    return GRID_MAP_6[Math.min(safeCount, 6)];
  }
  return GRID_MAP_4[Math.min(safeCount, 4)];
}
