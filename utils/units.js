// Display units. A forecast keeps the units of the provider that answered:
// NWS gives °F and mph, Open-Meteo gives °C and km/h. The `units` setting can
// override them: 'auto' keeps the provider units, 'f' shows °F and mph, and
// 'c' shows °C and km/h.

export const UNITS = ['auto', 'f', 'c']

export function isUnits(value) {
  return UNITS.indexOf(value) >= 0
}

/**
 * Converters for the screen. `forecast.unit` is the provider unit, for example
 * { temp: 'F', wind: 'mph' }.
 */
export function displayUnits(forecast, setting) {
  const provider = (forecast && forecast.unit) || { temp: 'F', wind: 'mph' }
  const fromF = provider.temp !== 'C'
  const wantC = setting === 'c' ? true : setting === 'f' ? false : provider.temp === 'C'
  // A change is needed when the provider unit and the wanted unit differ.
  const temp = fromF !== wantC
    ? (value) => round(value)
    : fromF
      ? (value) => convert(value, (n) => ((n - 32) * 5) / 9)
      : (value) => convert(value, (n) => (n * 9) / 5 + 32)
  const fromMph = provider.wind !== 'km/h'
  const wantKmh = wantC
  const speed = fromMph !== wantKmh
    ? (value) => round(value)
    : fromMph
      ? (value) => convert(value, (n) => n * 1.609344)
      : (value) => convert(value, (n) => n / 1.609344)
  return { temp: wantC ? 'C' : 'F', wind: wantKmh ? 'km/h' : 'mph', tempOf: temp, speedOf: speed }
}

function round(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return isFinite(number) ? Math.round(number) : null
}

function convert(value, change) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return isFinite(number) ? Math.round(change(number)) : null
}
