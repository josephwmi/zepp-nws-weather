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
  // Rain amounts come from Open-Meteo in millimetres. Show inches together
  // with °F, and millimetres together with °C.
  const imperial = !wantC
  return {
    temp: wantC ? 'C' : 'F',
    wind: wantKmh ? 'km/h' : 'mph',
    rain: imperial ? 'in' : 'mm',
    tempOf: temp,
    speedOf: speed,
    rainText: (value) => rainTextOf(value, imperial),
  }
}

function rainTextOf(value, imperial) {
  if (value === null || value === undefined || value === '') return ''
  const mm = Number(value)
  if (!isFinite(mm) || mm <= 0) return ''
  if (imperial) {
    const inch = mm / 25.4
    if (inch < 0.01) return '<0.01in'
    if (inch >= 1) {
      const rounded = Math.round(inch * 10) / 10
      return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}in`
    }
    return `${(Math.round(inch * 100) / 100).toFixed(2)}in`
  }
  if (mm < 0.1) return '<0.1mm'
  const rounded = mm >= 10 ? Math.round(mm) : Math.round(mm * 10) / 10
  return `${rounded}mm`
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
