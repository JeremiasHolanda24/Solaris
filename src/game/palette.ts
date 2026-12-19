export const PALETTE = {
  bgDeep: '#0B1320',
  bgRadial: '#132035',
  brass: '#E8B84B',
  brassSoft: '#B98D34',
  ivory: '#F4EFE6',
  coral: '#E85D4A',
  coralBright: '#FF7B66',
  teal: '#3EC1B0',
  bronze: '#D99B38',
  smokeLight: '#D6D0C4',
  smokeDark: '#6A7587',
  violet: '#E888FF',
  cyanBright: '#7AE4FF',
} as const;

const ALPHA_LUT_STEPS = 32;
const alphaLutCache = new Map<string, string[]>();

export function getAlphaRgba(rgb: string, alpha: number): string {
  let table = alphaLutCache.get(rgb);
  if (!table) {
    table = new Array<string>(ALPHA_LUT_STEPS + 1);
    for (let i = 0; i <= ALPHA_LUT_STEPS; i++) {
      const a = Math.round((i / ALPHA_LUT_STEPS) * 1000) / 1000;
      table[i] = `rgba(${rgb}, ${a})`;
    }
    alphaLutCache.set(rgb, table);
  }
  const idx = alpha <= 0 ? 0 : alpha >= 1 ? ALPHA_LUT_STEPS : (alpha * ALPHA_LUT_STEPS + 0.5) | 0;
  return table[idx];
}
