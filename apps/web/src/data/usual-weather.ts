export type UsualWeather = { highC: number; lowC: number; rainyDaysInTen: number };

const TORCY_1993_TO_2020 = [
  { highC: 7.4, lowC: 2.2, rainyDays: 11.9, days: 31 },
  { highC: 8.9, lowC: 2.3, rainyDays: 11.0, days: 28.25 },
  { highC: 12.6, lowC: 4.0, rainyDays: 10.1, days: 31 },
  { highC: 16.2, lowC: 6.1, rainyDays: 9.4, days: 30 },
  { highC: 19.7, lowC: 9.6, rainyDays: 9.7, days: 31 },
  { highC: 23.2, lowC: 12.7, rainyDays: 8.4, days: 30 },
  { highC: 25.6, lowC: 14.6, rainyDays: 7.9, days: 31 },
  { highC: 25.5, lowC: 14.2, rainyDays: 8.8, days: 31 },
  { highC: 21.5, lowC: 11.2, rainyDays: 8.3, days: 30 },
  { highC: 16.8, lowC: 8.8, rainyDays: 10.3, days: 31 },
  { highC: 11.1, lowC: 5.1, rainyDays: 10.8, days: 30 },
  { highC: 8.0, lowC: 2.9, rainyDays: 12.9, days: 31 },
];

export function usualWeatherOn(day: string): UsualWeather | null {
  const month = TORCY_1993_TO_2020[Number(day.slice(5, 7)) - 1];
  if (!month) return null;
  const { highC, lowC, rainyDays, days } = month;
  return { highC, lowC, rainyDaysInTen: Math.round((rainyDays / days) * 10) };
}
