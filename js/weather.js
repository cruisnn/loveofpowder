// Live snow and sky from Open-Meteo. No key, no account. If it fails the page simply says so.
import { clamp } from './light.js';

const PLACES = [['Niseko', 42.86, 140.70], ['Rusutsu', 42.748, 140.90], ['Kiroro', 43.083, 140.985], ['Furano', 43.33, 142.35], ['Kurodake', 43.68, 142.92]];
const URL_ = `https://api.open-meteo.com/v1/forecast?latitude=${PLACES.map((p) => p[1])}&longitude=${PLACES.map((p) => p[2])}`
  + '&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover&daily=snowfall_sum&past_days=3&forecast_days=4&timezone=Asia%2FTokyo';

// World Meteorological Organization weather codes: what to call it, and how hard it snows in the scene.
const CODES = {
  0: ['clear', 0], 1: ['mostly clear', 0], 2: ['some cloud', 0], 3: ['cloudy', 0], 45: ['fog', 0], 48: ['freezing fog', 0],
  51: ['drizzle', 0], 53: ['drizzle', 0], 55: ['drizzle', 0], 56: ['icy drizzle', 0], 57: ['icy drizzle', 0], 61: ['light rain', 0], 63: ['rain', 0], 65: ['heavy rain', 0], 66: ['icy rain', 0], 67: ['icy rain', 0],
  71: ['light snow', 0.4], 73: ['snowing', 0.65], 75: ['heavy snow', 1], 77: ['snow grains', 0.3], 80: ['showers', 0], 81: ['showers', 0], 82: ['showers', 0], 85: ['snow showers', 0.5], 86: ['heavy snow showers', 1],
  95: ['thunder', 0.3], 96: ['thunder', 0.3], 99: ['thunder', 0.3],
};

const weekday = (d, weekday) => new Date(d + 'T00:00Z').toLocaleDateString('en-AU', { weekday, timeZone: 'UTC' });

export async function weather() {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch(URL_, { signal: stop.signal }); if (!r.ok) throw new Error(r.status);
    const all = await r.json(), c = all[0].current, [words, snow] = CODES[c.weather_code] || ['', 0];
    // The camera looks east-south-east at Yotei, so work out how much of the wind crosses the picture.
    const to = (c.wind_direction_10m + 180) * Math.PI / 180, across = -(Math.sin(to) * 0.407 + Math.cos(to) * 0.914);
    return {
      now: { temp: Math.round(c.temperature_2m), words, cloud: clamp(c.cloud_cover / 100 * 0.85), snow: Math.max(snow, 0.05), wind: clamp(across * c.wind_speed_10m / 38, -1, 1) },
      places: all.map((p, i) => ({
        name: PLACES[i][0], temp: Math.round(p.current.temperature_2m),
        days: p.daily.time.map((d, k) => ({ day: k === 3 ? 'Today' : weekday(d, 'short'), full: weekday(d, 'long'), cm: Math.round(p.daily.snowfall_sum[k] || 0) })),
      })),
    };
  } catch { return null; } finally { clearTimeout(timer); }
}
