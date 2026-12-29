// Live check of the provider layer: runs app-side/forecast.js in Node against the
// real APIs, for a point inside the US and a point outside it.
//
//   node tools/check-forecast.mjs

import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../app-side/forecast.js', import.meta.url), 'utf8')
const module = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
const { fetchForecast } = module

async function getJson(url, headers) {
  const response = await fetch(url, { headers: headers || {} })
  const text = await response.text()
  let body = text
  try {
    body = JSON.parse(text)
  } catch (error) {
    body = text
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}${body && body.title ? ' ' + body.title : ''}`)
  }
  return body
}

const places = [
  ['Topeka, Kansas (NWS)', 39.0473, -95.6752],
  ['London, United Kingdom (fallback)', 51.5072, -0.1276],
]

let failed = false

for (const [label, lat, lon] of places) {
  const forecast = await fetchForecast(getJson, lat, lon)
  const now = forecast.now || {}
  console.log(`\n=== ${label} ===`)
  console.log(`source        : ${forecast.sourceLabel}${forecast.note ? `  (${forecast.note})` : ''}`)
  console.log(`place         : ${forecast.locationLabel}`)
  console.log(`now           : ${now.temp}°${forecast.unit.temp}, ${now.text}, humidity ${now.humidity}, dew ${now.dewPoint}°${forecast.unit.temp}, ${now.windDir} ${now.windSpeed} ${forecast.unit.wind}`)
  console.log(`hours         : ${(forecast.hours || []).length}  first ${(forecast.hours && forecast.hours[0] && forecast.hours[0].time) || '--'}`)
  console.log(`nowcast mm/15 : ${forecast.nowcast ? forecast.nowcast.join(', ') : 'none'}`)
  console.log(`air quality   : ${forecast.aqi === null || forecast.aqi === undefined ? 'none' : 'US AQI ' + forecast.aqi}`)
  console.log(`days returned : ${forecast.days.length}`)
  console.log(`alerts        : ${forecast.alerts.length}`)
  for (const day of forecast.days) {
    console.log(
      `  ${day.date} ${day.label}  ${String(day.hi === null ? '--' : day.hi).padStart(4)} / ${String(day.lo === null ? '--' : day.lo).padStart(4)}  ${String(day.pop === null ? '--' : day.pop + '%').padStart(5)}  rain ${day.rain === null || day.rain === undefined ? '--' : day.rain + ' mm'}  sun ${day.sunrise || '--'}-${day.sunset || '--'}  uv ${day.uv === null || day.uv === undefined ? '--' : day.uv}  ${day.text}`
    )
  }

  const withDetail = forecast.days.filter((day) => day.detail).length
  console.log(`detail text   : ${withDetail} of ${forecast.days.length} days`)
  const sample = forecast.days.find((day) => day.detail)
  if (sample) console.log(`  e.g. ${sample.label}: ${sample.detail.slice(0, 100)}`)
  const withNight = forecast.days.filter((day) => day.nightDetail).length
  console.log(`night text    : ${withNight} of ${forecast.days.length} days`)
  const nightSample = forecast.days.find((day) => day.nightDetail)
  if (nightSample) console.log(`  e.g. ${nightSample.label} night: ${nightSample.nightDetail.slice(0, 100)}`)
  console.log(`first hour    : ${forecast.hours && forecast.hours[0] ? JSON.stringify(forecast.hours[0]) : 'none'}`)
  console.log(`alerts detail : ${forecast.alerts.map((alert) => `${alert.event} [${alert.description ? alert.description.length + ' chars' : 'no text'}]`).join(', ') || 'none'}`)

  if (forecast.days.length !== 7) {
    console.error(`FAIL: expected 7 days, got ${forecast.days.length}`)
    failed = true
  }
  if (now.temp === null || now.temp === undefined) {
    console.error('FAIL: no current temperature')
    failed = true
  }
  const today = forecast.days[0] || {}
  if (!today.sunrise || !today.sunset) {
    console.error('FAIL: no sunrise or sunset for today')
    failed = true
  }
  if (today.uv === null || today.uv === undefined) {
    console.error('FAIL: no UV for today')
    failed = true
  }
  if (forecast.source === 'nws' && withDetail === 0) {
    console.error('FAIL: NWS gave no detailed text forecast')
    failed = true
  }
  if (forecast.source === 'nws' && withNight === 0) {
    console.error('FAIL: NWS gave no night text forecast')
    failed = true
  }
  if (!forecast.days.some((day) => day.rain !== null && day.rain !== undefined)) {
    console.error('FAIL: no expected rain amount for the days')
    failed = true
  }
  if (!Array.isArray(forecast.hours) || forecast.hours.length < 6) {
    console.error(`FAIL: expected hourly data, got ${forecast.hours ? forecast.hours.length : 0} hours`)
    failed = true
  }
  if (!Array.isArray(forecast.nowcast) || forecast.nowcast.length !== 4) {
    console.error('FAIL: expected 4 rain nowcast steps for the next 60 minutes')
    failed = true
  }
}

console.log(failed ? '\nCHECK FAILED' : '\nCHECK PASSED')
process.exit(failed ? 1 : 0)
