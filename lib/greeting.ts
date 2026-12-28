export const CITIES = {
  off: null,
  lagos: { label: "Lagos", lat: 6.52, lon: 3.38 },
  aba: { label: "Aba", lat: 5.11, lon: 7.37 },
  abuja: { label: "Abuja", lat: 9.08, lon: 7.4 },
  portharcourt: { label: "Port Harcourt", lat: 4.82, lon: 7.03 },
} as const;

export type City = keyof typeof CITIES;
export type Weather = { temp: number; code: number };

// Islamic dates depend on moon sighting: these are estimates. Add new years here.
const MOON: Record<string, string> = {
  "2027-02-08": "Ramadan Kareem",
  "2027-03-09": "Eid Mubarak", "2027-03-10": "Eid Mubarak",
  "2027-05-16": "Eid Mubarak", "2027-05-17": "Eid Mubarak",
  "2028-02-27": "Eid Mubarak",
};

const FIXED: Record<string, string> = {
  "1-1": "Happy New Year", "2-14": "Happy Valentine's Day", "5-1": "Happy Workers' Day",
  "5-27": "Happy Children's Day", "6-12": "Happy Democracy Day", "10-1": "Happy Independence Day",
  "12-24": "Merry Christmas Eve", "12-25": "Merry Christmas", "12-26": "Happy Boxing Day",
};

function easter(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}

export function festival(now: Date) {
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
  const moon = MOON[`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`];
  if (moon) return moon;
  const days = Math.round((new Date(y, m - 1, d).getTime() - easter(y).getTime()) / 86_400_000);
  if (days === -2) return "Have a blessed Good Friday";
  if (days === 0 || days === 1) return "Happy Easter";
  return FIXED[`${m}-${d}`] ?? null;
}

// Festivals always win. Otherwise one of the others is picked, so it changes from chat to chat.
export function greeting(name: string, now: Date, weather: Weather | null, random = Math.random) {
  const special = festival(now);
  if (special) return { text: `${special}, ${name}`, fromWeather: false };

  const hour = now.getHours();
  const time = hour < 5 ? "You dey up late" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const month = now.getMonth() + 1;
  const season = month >= 11 || month <= 2 ? "How's the harmattan" : month >= 4 && month <= 10 ? "How's the rainy season" : null;
  const sky = !weather ? null
    : weather.code >= 51 ? "Rain dey fall o"
    : weather.temp >= 31 ? "How's the heat"
    : weather.temp <= 23 ? "How's the cold" : null;

  const pool = [time, time, "How far", season, sky, sky].filter((x): x is string => !!x);
  const pick = pool[Math.floor(random() * pool.length)];
  const question = pick.startsWith("How") || pick.startsWith("You dey");
  return { text: `${pick}, ${name}${question ? "?" : ""}`, fromWeather: pick === sky };
}
