// Light-time maths and number formatting.
export const C_KM_S = 299792.458;
export const AU_KM = 149597870.7;
const DAY_MS = 86400000;

// Daily geocentric distances from NASA/JPL Horizons, interpolated to any moment.
export function makeEphemeris(json) {
  const start = Date.parse(json.start + 'T00:00:00Z');
  const step = json.stepDays * DAY_MS;
  const bodies = json.bodies;
  function km(body, ms = Date.now()) {
    const arr = bodies[body];
    const n = arr.length;
    const x = (ms - start) / step;
    if (x <= 0) return arr[0];
    if (x >= n - 1) {
      // Past the table: Voyager keeps receding at last year's average pace; planets hold.
      if (body === 'voyager1') return arr[n - 1] + ((arr[n - 1] - arr[n - 366]) / 365) * (x - (n - 1));
      return arr[n - 1];
    }
    const i = Math.floor(x);
    return arr[i] + (arr[i + 1] - arr[i]) * (x - i);
  }
  return { km, seconds: (body, ms) => km(body, ms) / C_KM_S };
}

const pad = (n, w = 2) => String(n).padStart(w, '0');

// 00:09:17.04 style readout (hours keep counting past 24).
export function clock(sec) {
  const cs = Math.max(0, Math.floor(sec * 100 + 1e-6));
  const h = Math.floor(cs / 360000);
  const m = Math.floor(cs / 6000) % 60;
  const s = Math.floor(cs / 100) % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(cs % 100)}`;
}

export const kmText = (km) => `${Math.round(km).toLocaleString('en-US')} km`;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// "8 minutes, 11 seconds": the chapter headline for each stop. Truncated like the clock above it,
// so 00:08:11.55 reads as 8 minutes, 11 seconds, never 12.
export function phrase(sec) {
  if (sec < 60) return `${(Math.floor(sec * 100) / 100).toFixed(2)} seconds`;
  const pair = (big, bigWord, small, smallWord) =>
    small ? `${plural(big, bigWord)}, ${plural(small, smallWord)}` : plural(big, bigWord);
  if (sec < 3600) {
    const t = Math.floor(sec);
    return pair(Math.floor(t / 60), 'minute', t % 60, 'second');
  }
  const t = Math.floor(sec / 60);
  return pair(Math.floor(t / 60), 'hour', t % 60, 'minute');
}

// Compact form for the distance ruler: "1.3 s", "8 min", "1 h 15 min".
export function short(sec) {
  if (sec < 60) return `${sec.toFixed(1)} s`;
  if (sec < 3600) return `${Math.round(sec / 60)} min`;
  const t = Math.round(sec / 60);
  const m = t % 60;
  return m ? `${Math.floor(t / 60)} h ${m} min` : `${Math.floor(t / 60)} h`;
}

// "in 23 h 58 min" / "in 41 s"
export function until(sec) {
  if (sec < 60) return `in ${Math.max(1, Math.ceil(sec))} s`;
  if (sec < 3600) return `in ${Math.floor(sec / 60)} min ${pad(Math.floor(sec % 60))} s`;
  return `in ${Math.floor(sec / 3600)} h ${pad(Math.floor((sec % 3600) / 60))} min`;
}
