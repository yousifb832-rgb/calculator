// Chapter settings: the colour field, the giant word's colour, text colours, the monitor's trace,
// and the rhythm the monitor shows while you're there. Index 0 is the title, 9 the closing page.
export const CHAPTERS = [
  { id: 'start', word: 'Life support', field: '#000000', mega: '#e9ece6', ink: '#eef1ec', dim: '#9aa39d', trace: '#55f09a', rhythm: 'sinus', hr: 72, beep: 0.7 },
  { id: 'stethoscope', name: 'Stethoscope', word: 'Stethoscope', year: 1816, field: '#2a170f', mega: '#3f2618', ink: '#f6e8d8', dim: '#bfa38c', trace: '#55f09a', rhythm: 'sinus', hr: 72, beep: 0 },
  { id: 'syringe', name: 'Hypodermic syringe', word: 'Syringe', year: 1853, field: '#0b3a33', mega: '#105045', ink: '#e7f6f1', dim: '#93c3b7', trace: '#55f09a', rhythm: 'sinus', hr: 84, beep: 0.35 },
  { id: 'xray', name: 'X-ray', word: 'X-ray', year: 1895, field: '#0c1a27', mega: '#15293d', ink: '#eaf2f9', dim: '#90a8bf', trace: '#55f09a', rhythm: 'sinus', hr: 66, beep: 0.3 },
  { id: 'ironlung', name: 'Iron lung', word: 'Iron lung', year: 1928, field: '#a9c5b0', mega: '#9bb9a2', ink: '#0e2118', dim: '#3a5645', trace: '#0b6b3a', rhythm: 'sinus', hr: 104, beep: 0.3, resp: true },
  { id: 'dialysis', name: 'Artificial kidney', word: 'Dialysis', year: 1945, field: '#2b0509', mega: '#420b12', ink: '#fdeced', dim: '#d59ca3', trace: '#55f09a', rhythm: 'sinus', hr: 92, beep: 0.3 },
  { id: 'defib', name: 'Defibrillator', word: 'Defibrillator', year: 1947, field: '#000000', mega: '#221806', ink: '#f4f1ea', dim: '#a9a294', trace: '#55f09a', rhythm: 'vf', hr: 0, beep: 0.8 },
  { id: 'pacemaker', name: 'Pacemaker', word: 'Pacemaker', year: 1958, field: '#2e3033', mega: '#3b3e42', ink: '#eff1f3', dim: '#a8aeb5', trace: '#55f09a', rhythm: 'paced', hr: 70, beep: 0.55 },
  { id: 'mri', name: 'MRI scanner', word: 'MRI', year: 1977, field: '#061a4d', mega: '#0c2a6e', ink: '#ebf1ff', dim: '#94a8da', trace: '#55f09a', rhythm: 'sinus', hr: 62, beep: 0 },
  { id: 'end', word: 'Still running', field: '#f1f3ef', mega: '#e1e6df', ink: '#10171b', dim: '#59646a', trace: '#0b6b3a', rhythm: 'sinus', hr: 72, beep: 0.5 },
];

// World life expectancy at birth (Our World in Data: Riley 2005 for the early years, UN World
// Population Prospects 2024 from 1950). Years between the points are interpolated, so read "about".
const LIFE = [
  [1800, 28.5], [1816, 29.0], [1853, 29.4], [1895, 31.9], [1913, 34.1], [1928, 38.7], [1945, 44.6],
  [1950, 46.4], [1958, 51.6], [1977, 59.2], [2000, 67.2], [2019, 72.6], [2023, 73.2],
];

export function lifeAt(year) {
  if (year <= LIFE[0][0]) return LIFE[0][1];
  for (let i = 1; i < LIFE.length; i++) {
    const [y1, v1] = LIFE[i];
    if (year <= y1) {
      const [y0, v0] = LIFE[i - 1];
      return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
    }
  }
  return LIFE[LIFE.length - 1][1];
}
export const LIFE_LATEST = LIFE[LIFE.length - 1];

// Running totals for the closing page, per second, from yearly figures.
const YEAR_S = 365.25 * 24 * 3600;
export const RATES = {
  injections: 16e9 / YEAR_S, // WHO: about 16 billion injections a year
  xrays: 4.2e9 / YEAR_S, // UNSCEAR 2020: about 4.2 billion diagnostic exams a year
  pacemakers: 1e6 / YEAR_S, // about a million new pacemakers a year
  heartbeats: 70 / 60, // a resting heart, roughly
};
