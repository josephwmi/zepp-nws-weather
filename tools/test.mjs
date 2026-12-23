// Offline tests for the forecast parsing, units, languages, text helpers and
// the text page split. No network, no watch.
//
//   npm test

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// The app files are ES modules without a .mjs ending. Load the text as a data
// URL, the same way tools/check-forecast.mjs does.
async function load(name) {
  const source = await readFile(new URL(`../${name}`, import.meta.url), 'utf8')
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
}

const forecast = await load('app-side/forecast.js')
const i18n = await load('utils/i18n.js')
const units = await load('utils/units.js')
const format = await load('utils/format.js')
const layout = await load('utils/layout.js')
const textUtil = await load('utils/text.js')
const fixture = await load('utils/fixture.js')
const location = await load('utils/location.js')

const say = (key, vars) => i18n.t('en', key, vars)

// ---------------------------------------------------------------- fixtures

function nwsFixture() {
  const periods = []
  for (let day = 0; day < 8; day += 1) {
    const date = String(15 + day).padStart(2, '0')
    periods.push({
      startTime: `2026-12-${date}T06:00:00-06:00`,
      isDaytime: true,
      temperature: 50 + day,
      shortForecast: 'Sunny',
      windSpeed: '10 to 15 mph',
      windDirection: 'SW',
      probabilityOfPrecipitation: { value: 20 },
      detailedForecast: `Sunny, with a high near ${50 + day}.`,
    })
    periods.push({
      startTime: `2026-12-${date}T18:00:00-06:00`,
      isDaytime: false,
      temperature: 30 + day,
      shortForecast: 'Clear',
      windSpeed: '5 mph',
      windDirection: 'NW',
      probabilityOfPrecipitation: { value: 10 },
    })
  }
  const hourlyPeriods = []
  for (let hour = 0; hour < 14; hour += 1) {
    hourlyPeriods.push({
      startTime: `2026-12-15T${String(6 + hour).padStart(2, '0')}:00:00-06:00`,
      temperature: 50 + hour,
      dewpoint: { value: 1 },
      relativeHumidity: { value: 70 },
      windSpeed: '10 mph',
      windDirection: 'S',
      shortForecast: 'Sunny',
      isDaytime: true,
      probabilityOfPrecipitation: { value: 10 },
    })
  }
  return {
    point: { properties: { forecast: 'https://api.weather.gov/gridpoints/TOP/1,1/forecast', forecastHourly: 'https://api.weather.gov/gridpoints/TOP/1,1/hourly', relativeLocation: { properties: { city: 'Topeka', state: 'KS' } } } },
    forecast: { properties: { periods } },
    hourly: { properties: { periods: hourlyPeriods } },
    alerts: { features: [{ properties: { event: 'Wind Advisory', severity: 'Minor' } }] },
    lat: 39.0473,
    lon: -95.6752,
  }
}

function openMeteoFixture() {
  const times = []
  const temps = []
  const pops = []
  for (let hour = 0; hour < 48; hour += 1) {
    const day = hour < 24 ? '15' : '16'
    times.push(`2026-12-${day}T${String(hour % 24).padStart(2, '0')}:00`)
    temps.push(8 + (hour % 24) / 2)
    pops.push(hour % 24 < 6 ? 5 : 40)
  }
  const dates = []
  for (let day = 0; day < 7; day += 1) dates.push(`2026-12-${String(15 + day).padStart(2, '0')}`)
  return {
    latitude: 51.5072,
    longitude: -0.1276,
    current: {
      time: '2026-12-15T14:30',
      temperature_2m: 9.4,
      apparent_temperature: 7.2,
      relative_humidity_2m: 80,
      dew_point_2m: 5.4,
      wind_speed_10m: 12.2,
      wind_direction_10m: 225,
      weather_code: 3,
      is_day: 1,
      precipitation: 0,
    },
    hourly: { time: times, temperature_2m: temps, precipitation_probability: pops },
    minutely_15: { precipitation: [0, 0, 0.44, 1.62, 2] },
    daily: {
      time: dates,
      weather_code: dates.map(() => 3),
      temperature_2m_max: dates.map(() => 10.2),
      temperature_2m_min: dates.map(() => 4.6),
      precipitation_probability_max: dates.map(() => 40),
      wind_speed_10m_max: dates.map(() => 20),
      sunrise: dates.map(() => '2026-12-15T07:58'),
      sunset: dates.map(() => '2026-12-15T15:54'),
      uv_index_max: dates.map(() => 1.2),
    },
  }
}

function openMeteoExtra() {
  return {
    daily: {
      time: ['2026-12-15'],
      sunrise: ['2026-12-15T07:34'],
      sunset: ['2026-12-15T17:01'],
      uv_index_max: [1.9],
    },
    minutely_15: { precipitation: [0, 0, 0.3, 1.1] },
  }
}

// ------------------------------------------------------------ forecast.js

test('normalizeNws: days, detail, hours, dew point', () => {
  const data = forecast.normalizeNws(nwsFixture())
  assert.equal(data.source, 'nws')
  assert.equal(data.unit.temp, 'F')
  assert.equal(data.locationLabel, 'Topeka, KS')
  assert.equal(data.days.length, 7)
  assert.equal(data.days[0].detail, 'Sunny, with a high near 50.')
  assert.equal(data.days[0].hi, 50)
  assert.equal(data.days[0].lo, 30)
  assert.equal(data.days[0].pop, 20)
  assert.equal(data.now.dewPoint, 34, '1 C is 34 F')
  assert.equal(data.hours.length, 12)
  assert.equal(data.hours[0].time, '06:00')
  assert.equal(data.hours[0].temp, 50)
  assert.equal(data.hours[0].pop, 10)
  assert.equal(data.hours[11].time, '17:00')
  assert.equal(data.nowcast, null)
  assert.equal(data.aqi, null)
  assert.deepEqual(data.alerts, [{ event: 'Wind Advisory', severity: 'Minor' }])
})

test('normalizeOpenMeteo: days, hours from the current hour, nowcast, dew point', () => {
  const data = forecast.normalizeOpenMeteo(openMeteoFixture(), 51.5072, -0.1276)
  assert.equal(data.source, 'open-meteo')
  assert.equal(data.unit.temp, 'C')
  assert.equal(data.locationLabel, '51.51, -0.13')
  assert.equal(data.days.length, 7)
  assert.equal(data.days[0].detail, '')
  assert.equal(data.days[0].hi, 10)
  assert.equal(data.days[0].lo, 5)
  assert.equal(data.now.temp, 9)
  assert.equal(data.now.feels, 7)
  assert.equal(data.now.dewPoint, 5)
  assert.equal(data.now.windDir, 'SW')
  assert.equal(data.hours.length, 12)
  assert.equal(data.hours[0].time, '14:00', 'starts at the current hour')
  assert.equal(data.hours[0].pop, 40)
  assert.equal(data.hours[11].time, '01:00', 'goes over midnight')
  assert.deepEqual(data.nowcast, [0, 0, 0.4, 1.6])
})

test('nowcastFrom and normalizeAqi give null for missing data', () => {
  assert.equal(forecast.nowcastFrom({}), null)
  assert.equal(forecast.nowcastFrom({ minutely_15: { precipitation: [] } }), null)
  assert.deepEqual(forecast.nowcastFrom({ minutely_15: { precipitation: [0.04, 0, 0.5, 3] } }), [0, 0, 0.5, 3])
  assert.equal(forecast.normalizeAqi({}), null)
  assert.equal(forecast.normalizeAqi({ current: { us_aqi: null } }), null)
  assert.equal(forecast.normalizeAqi({ current: { us_aqi: 41.6 } }), 42)
})

test('fetchForecast (NWS): adds sun values, nowcast and air quality', async () => {
  const fixture = nwsFixture()
  const calls = []
  const getJson = async (url) => {
    calls.push(url)
    if (url.includes('api.weather.gov/points/')) return fixture.point
    if (url.includes('/gridpoints/') && url.endsWith('/forecast')) return fixture.forecast
    if (url.includes('/hourly')) return fixture.hourly
    if (url.includes('api.weather.gov/alerts')) return fixture.alerts
    if (url.includes('air-quality-api.open-meteo.com')) return { current: { us_aqi: 42.4 } }
    if (url.includes('api.open-meteo.com')) return openMeteoExtra()
    throw new Error(`unexpected URL ${url}`)
  }
  const data = await forecast.fetchForecast(getJson, 39.0473, -95.6752)
  assert.equal(data.source, 'nws')
  assert.equal(data.sourceLabel, 'NWS+Open-Meteo')
  assert.equal(data.days[0].sunrise, '07:34')
  assert.equal(data.days[0].sunset, '17:01')
  assert.equal(data.days[0].uv, 2)
  assert.deepEqual(data.nowcast, [0, 0, 0.3, 1.1])
  assert.equal(data.aqi, 42)
  assert.equal(calls.length, 6)
})

test('fetchForecast: a failed air quality call does not fail the forecast', async () => {
  const fixture = nwsFixture()
  const getJson = async (url) => {
    if (url.includes('api.weather.gov/points/')) return fixture.point
    if (url.includes('/hourly')) return fixture.hourly
    if (url.includes('api.weather.gov/alerts')) return fixture.alerts
    if (url.includes('air-quality')) throw new Error('HTTP 503')
    if (url.includes('api.open-meteo.com')) return openMeteoExtra()
    return fixture.forecast
  }
  const data = await forecast.fetchForecast(getJson, 39.0473, -95.6752)
  assert.equal(data.source, 'nws')
  assert.equal(data.aqi, null)
})

test('fetchForecast (outside US): Open-Meteo with note and air quality', async () => {
  const json = openMeteoFixture()
  let nwsCalled = 0
  const getJson = async (url) => {
    if (url.includes('api.weather.gov')) {
      nwsCalled += 1
      throw new Error('HTTP 404')
    }
    if (url.includes('air-quality-api.open-meteo.com')) return { current: { us_aqi: 30 } }
    return json
  }
  const data = await forecast.fetchForecast(getJson, 51.5072, -0.1276)
  assert.equal(data.source, 'open-meteo')
  assert.match(data.note, /NWS: HTTP 404/)
  assert.equal(data.aqi, 30)
  assert.equal(data.days.length, 7)
  assert.equal(data.hours.length, 12)
  assert.equal(nwsCalled, 1, 'stops after the first NWS failure')
})

test('parseIpLocation and fetchApproxLocation: use the first service with a valid point', async () => {
  assert.equal(forecast.parseIpLocation(null), null)
  assert.equal(forecast.parseIpLocation({ success: false }), null)
  assert.equal(forecast.parseIpLocation({ latitude: 'bad', longitude: 1 }), null)
  assert.equal(forecast.parseIpLocation({ latitude: 0, longitude: 0 }), null)
  assert.equal(forecast.parseIpLocation({ latitude: 120, longitude: 10 }), null)
  assert.deepEqual(forecast.parseIpLocation({ latitude: 42.9633635, longitude: -85.6680938, city: 'Grand Rapids' }), {
    lat: 42.9633635,
    lon: -85.6680938,
    city: 'Grand Rapids',
  })
  assert.deepEqual(forecast.parseIpLocation({ latitude: '30.0516', longitude: '-95.4707' }), {
    lat: 30.0516,
    lon: -95.4707,
    city: '',
  })
  const calls = []
  const approx = await forecast.fetchApproxLocation(async (url) => {
    calls.push(url)
    if (url.includes('ipwho.is')) throw new Error('HTTP 503')
    return { latitude: '30.0516', longitude: '-95.4707', city: 'Spring' }
  })
  assert.deepEqual(approx, { lat: 30.0516, lon: -95.4707, city: 'Spring' })
  assert.equal(calls.length, 2, 'the second service is used when the first fails')
  assert.equal(await forecast.fetchApproxLocation(async () => ({})), null)
})

test('geocodingUrl and searchCities: city search results', async () => {
  const url = forecast.geocodingUrl('New York', 'de')
  assert.equal(
    url,
    'https://geocoding-api.open-meteo.com/v1/search?name=New%20York&count=5&language=de&format=json',
  )
  const seen = []
  const results = await forecast.searchCities(async (requestUrl) => {
    seen.push(requestUrl)
    return {
      results: [
        { name: 'Paris', admin1: 'Ile-de-France', country: 'France', country_code: 'FR', latitude: 48.8534, longitude: 2.3488 },
        { name: 'Paris', admin1: 'Texas', country: 'United States', country_code: 'US', latitude: 33.66, longitude: -95.55 },
        { name: '', latitude: 1, longitude: 2 },
        { name: 'Bad', latitude: 200, longitude: 2 },
        { name: 'A', latitude: 1, longitude: 1 },
        { name: 'B', latitude: 2, longitude: 2 },
        { name: 'C', latitude: 3, longitude: 3 },
        { name: 'D', latitude: 4, longitude: 4 },
        { name: 'E', latitude: 5, longitude: 5 },
      ],
    }
  }, 'Paris', 'fr')
  assert.equal(seen.length, 1)
  assert.ok(seen[0].includes('name=Paris'))
  assert.ok(seen[0].includes('language=fr'))
  assert.equal(results.length, 5, 'no more than five results')
  assert.equal(results[0].label, 'Paris, FR')
  assert.equal(results[0].labelText, 'Paris, Ile-de-France, FR')
  assert.equal(results[1].label, 'Paris, US')
  assert.equal(results[0].lat, 48.8534)
  const empty = await forecast.searchCities(async () => {
    throw new Error('must not be called')
  }, '   ', 'en')
  assert.deepEqual(empty, [])
})

// ----------------------------------------------------------------- units.js

test('displayUnits: auto keeps the provider units', () => {
  const f = units.displayUnits({ unit: { temp: 'F', wind: 'mph' } }, 'auto')
  assert.equal(f.temp, 'F')
  assert.equal(f.wind, 'mph')
  assert.equal(f.tempOf(50), 50)
  assert.equal(f.speedOf(15), 15)
  const c = units.displayUnits({ unit: { temp: 'C', wind: 'km/h' } }, 'auto')
  assert.equal(c.temp, 'C')
  assert.equal(c.wind, 'km/h')
  assert.equal(c.tempOf(10), 10)
  assert.equal(c.speedOf(20), 20)
})

test('displayUnits: °F to °C and mph to km/h', () => {
  const m = units.displayUnits({ unit: { temp: 'F', wind: 'mph' } }, 'c')
  assert.equal(m.temp, 'C')
  assert.equal(m.wind, 'km/h')
  assert.equal(m.tempOf(32), 0)
  assert.equal(m.tempOf(50), 10)
  assert.equal(m.tempOf(-40), -40)
  assert.equal(m.speedOf(10), 16)
  assert.equal(m.tempOf(null), null)
  assert.equal(m.speedOf(undefined), null)
})

test('displayUnits: °C to °F and km/h to mph', () => {
  const i = units.displayUnits({ unit: { temp: 'C', wind: 'km/h' } }, 'f')
  assert.equal(i.temp, 'F')
  assert.equal(i.wind, 'mph')
  assert.equal(i.tempOf(0), 32)
  assert.equal(i.tempOf(10), 50)
  assert.equal(i.tempOf(100), 212)
  assert.equal(i.speedOf(16), 10)
  assert.equal(units.displayUnits(null, 'auto').temp, 'F')
})

// ----------------------------------------------------------------- i18n.js

test('i18n: all languages have the same keys', () => {
  const english = i18n.keysOf('en')
  for (const lang of i18n.LANGS) {
    assert.deepEqual(i18n.keysOf(lang), english, `keys of ${lang}`)
  }
})

test('i18n: lookup, fallback and variables', () => {
  assert.equal(i18n.t('en', 'days7'), '7 days')
  assert.equal(i18n.t('de', 'days7'), '7 Tage')
  assert.equal(i18n.t('es', 'days7'), '7 días')
  assert.equal(i18n.t('fr', 'days7'), '7 jours')
  assert.equal(i18n.t('xx', 'days7'), '7 days', 'unknown language uses English')
  assert.equal(i18n.t('de', 'noSuchKey'), 'noSuchKey')
  assert.equal(i18n.t('en', 'ageMin', { n: 5 }), '5 min')
  assert.equal(i18n.t('de', 'aqi', { v: 42 }), 'AQI 42')
})

test('i18n: localized weekday and month names', () => {
  assert.equal(i18n.weekdayName('2026-12-15', 'en'), 'Tue')
  assert.equal(i18n.weekdayName('2026-12-15', 'de'), 'Di')
  assert.equal(i18n.weekdayName('2026-12-15', 'es'), 'Mar')
  assert.equal(i18n.weekdayName('2026-12-15', 'fr'), 'Mar')
  assert.equal(i18n.weekdayName('bad', 'en'), '')
  assert.equal(i18n.monthName(12, 'en'), 'Dec')
  assert.equal(i18n.monthName(12, 'de'), 'Dez')
  assert.equal(i18n.monthName(12, 'fr'), 'Déc')
  assert.equal(i18n.monthName(13, 'en'), '')
})

// --------------------------------------------------------------- format.js

test('nowcastText: dry, rain now, rain later', () => {
  assert.equal(format.nowcastText(null, say), '')
  assert.equal(format.nowcastText([], say), '')
  assert.equal(format.nowcastText([0, 0, 0, 0], say), 'No rain in the next hour')
  assert.equal(format.nowcastText([0.05, 0, 0, 0], say), 'No rain in the next hour')
  assert.equal(format.nowcastText([0.3, 0.5, 0, 0], say), 'Rain now, stops in about 30 min')
  assert.equal(format.nowcastText([0.3, 0, 0.5, 0.5], say), 'Rain now, stops in about 15 min')
  assert.equal(format.nowcastText([0.3, 0.5, 0.2, 0.1], say), 'Rain now, for an hour or more')
  assert.equal(format.nowcastText([0, 0.2, 0, 0], say), 'Rain in about 15 min')
  assert.equal(format.nowcastText([0, 0, 0.2, 0.8], say), 'Rain in about 30 min')
  assert.equal(format.nowcastText([0, 0, 0, 0.2], say), 'Rain in about 45 min')
})

test('ageText: nothing while fresh, minutes, then hours', () => {
  const now = 1000000000
  const fresh = 30 * 60 * 1000
  assert.equal(format.ageText(now - 10 * 60000, now, fresh, say), '')
  assert.equal(format.ageText(now - 30 * 60000, now, fresh, say), '')
  assert.equal(format.ageText(now - 31 * 60000, now, fresh, say), '31 min')
  assert.equal(format.ageText(now - 120 * 60000, now, fresh, say), '2 h')
  assert.equal(format.ageText(now - 24 * 3600000, now, fresh, say), '24 h')
  assert.equal(format.ageText(0, now, fresh, say), '')
})

test('newAlertEvents: only events that were not there before', () => {
  const wind = { event: 'Wind Advisory' }
  const flood = { event: 'Flood Watch' }
  assert.deepEqual(format.newAlertEvents(null, { alerts: [wind] }), ['Wind Advisory'])
  assert.deepEqual(format.newAlertEvents({ alerts: [wind] }, { alerts: [wind] }), [])
  assert.deepEqual(format.newAlertEvents({ alerts: [wind] }, { alerts: [wind, flood] }), ['Flood Watch'])
  assert.deepEqual(format.newAlertEvents({ alerts: [wind, flood] }, { alerts: [wind] }), [])
  assert.deepEqual(format.newAlertEvents({ alerts: [] }, {}), [])
})

test('addPlace: adds, skips duplicates, stops at five', () => {
  let list = []
  list = format.addPlace(list, { lat: 39.04, lon: -95.67, label: 'Topeka, KS' })
  assert.equal(list.length, 1)
  list = format.addPlace(list, { lat: 39.0405, lon: -95.6704, label: 'Same place' })
  assert.equal(list.length, 1, 'near the same position is a duplicate')
  list = format.addPlace(list, { lat: 'bad', lon: 1, label: 'Bad' })
  assert.equal(list.length, 1)
  for (let i = 0; i < 10; i += 1) list = format.addPlace(list, { lat: 10 + i, lon: 20 + i, label: `P${i}` })
  assert.equal(list.length, 5)
  assert.equal(list[0].label, 'Topeka, KS', 'oldest place stays first')
})

// --------------------------------------------------------------- layout.js

test('paginate: splits on words and keeps every word', () => {
  // 10 characters per line, one line per 12 px, box 36 px tall: 30 characters.
  const measure = (text) => Math.ceil(text.length / 10) * 12
  const body = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen'
  const pages = layout.paginate(body, measure, 36)
  assert.ok(pages.length > 1)
  assert.equal(pages.join(' '), body, 'no word is lost or changed')
  for (const page of pages) {
    assert.ok(measure(page) <= 36, `page fits: ${page}`)
    assert.ok(page.length > 0)
  }
})

test('paginate: short text is one page, empty text is one empty page', () => {
  const measure = (text) => text.length * 2
  assert.deepEqual(layout.paginate('Mostly cloudy.', measure, 100), ['Mostly cloudy.'])
  assert.deepEqual(layout.paginate('', measure, 100), [''])
  assert.deepEqual(layout.paginate(null, measure, 100), [''])
})

test('fixture: the long text needs more than one page', () => {
  const day = fixture.fixtureDay('long')
  assert.ok(day && day.detail.length > 1000)
  assert.equal(fixture.fixtureDay('unknown'), null)
  const measure = (text) => Math.ceil(text.length / 40) * 20
  const pages = layout.paginate(day.detail, measure, 288)
  assert.ok(pages.length > 1, `pages: ${pages.length}`)
  assert.equal(pages.join(' '), day.detail)
})

test('paginate: a word taller than the box still goes on its own page', () => {
  const measure = (text) => (text.length > 5 ? 100 : 10)
  const pages = layout.paginate('tiny enormouslylongword', measure, 50)
  assert.deepEqual(pages, ['tiny', 'enormouslylongword'])
})

// --------------------------------------------------------- utils/location.js

function fakeClock() {
  let nextId = 0
  const jobs = new Map()
  return {
    schedule(fn, ms) {
      nextId += 1
      jobs.set(nextId, { fn, ms })
      return nextId
    },
    cancel(id) {
      jobs.delete(id)
    },
    delays() {
      return Array.from(jobs.values()).map((job) => job.ms)
    },
    fireNext() {
      const first = jobs.entries().next()
      if (first.done) return false
      const [id, job] = first.value
      jobs.delete(id)
      job.fn()
      return true
    },
    count() {
      return jobs.size
    },
  }
}

test('location flow: 30 s wait then fallback on an invalid GPS status', () => {
  const clock = fakeClock()
  const requests = []
  const flow = location.createLocationFlow({
    gpsStatus: () => 'V',
    getCoords: () => null,
    requestApprox: (reloadOnFail, force) => {
      requests.push({ reloadOnFail, force })
      return true
    },
    schedule: clock.schedule,
    cancel: clock.cancel,
  })
  assert.equal(location.GPS_WAIT_MS, 30000)
  flow.start()
  assert.deepEqual(clock.delays(), [30000])
  assert.equal(requests.length, 0, 'no fallback before the wait ends')
  clock.fireNext()
  assert.deepEqual(requests, [{ reloadOnFail: false, force: false }])
  assert.equal(clock.count(), 0)
})

test('location flow: A status keeps waiting and does not fall back', () => {
  const clock = fakeClock()
  const requests = []
  let status = 'A'
  const flow = location.createLocationFlow({
    gpsStatus: () => status,
    getCoords: () => null,
    requestApprox: () => {
      requests.push('approx')
      return true
    },
    schedule: clock.schedule,
    cancel: clock.cancel,
  })
  flow.start()
  clock.fireNext()
  assert.equal(requests.length, 0, 'still positioning: no approximate request')
  assert.deepEqual(clock.delays(), [30000], 'checks again later')
  assert.equal(flow.active(), true)
  status = 'V'
  clock.fireNext()
  assert.deepEqual(requests, ['approx'])
  assert.equal(clock.count(), 0)
})

test('location flow: a GPS fix stops the timer and replaces an approximate position', () => {
  const clock = fakeClock()
  const fixes = []
  const flow = location.createLocationFlow({
    gpsStatus: () => 'A',
    getCoords: () => ({ lat: 48.85, lon: 2.35, approx: true, at: 1 }),
    requestApprox: () => {
      throw new Error('must not fall back')
    },
    onGpsFix: (lat, lon, moved) => fixes.push({ lat, lon, moved }),
    schedule: clock.schedule,
    cancel: clock.cancel,
  })
  flow.start()
  assert.equal(clock.count(), 1)
  flow.gpsFix(48.86, 2.36)
  assert.deepEqual(fixes, [{ lat: 48.86, lon: 2.36, moved: true }])
  assert.equal(clock.count(), 0)
})

test('location helpers: fixReplaces, DMS decimal and valid points', () => {
  assert.equal(location.fixReplaces(null, 1, 1), true)
  assert.equal(location.fixReplaces({ lat: 1, lon: 1, approx: true }, 1, 1), true)
  assert.equal(location.fixReplaces({ lat: 1, lon: 1, approx: false }, 1.01, 1.01), false)
  assert.equal(location.fixReplaces({ lat: 1, lon: 1, approx: false }, 1.03, 1.01), true)
  assert.equal(location.decimalOf(12.5), 12.5)
  assert.equal(location.decimalOf({ degrees: 42, minutes: 57, seconds: 0, direction: 'N' }), 42.95)
  assert.equal(location.decimalOf({ degrees: 85, minutes: 40, seconds: 0, direction: 'W' }), -(85 + 40 / 60))
  assert.ok(isNaN(location.decimalOf('bad')))
  assert.equal(location.validPoint(42.9, -85.6), true)
  assert.equal(location.validPoint(0, 0), false)
  assert.equal(location.validPoint(200, 1), false)
  assert.equal(location.validPoint(NaN, 1), false)
})

test('location flow: source line tap refreshes an approximate position', () => {
  const clock = fakeClock()
  const calls = []
  let status = 'V'
  let coords = { lat: 42.9, lon: -85.6, approx: true, at: 100 }
  const flow = location.createLocationFlow({
    gpsStatus: () => status,
    getCoords: () => coords,
    requestApprox: (reloadOnFail, force) => {
      calls.push({ reloadOnFail, force })
      return true
    },
    schedule: clock.schedule,
    cancel: clock.cancel,
  })
  assert.equal(flow.tap(false), true)
  assert.deepEqual(calls, [{ reloadOnFail: true, force: true }])
  assert.equal(flow.tap(true), false, 'a fresh approximate position does not refresh again')
  status = 'A'
  assert.equal(flow.tap(false), false, 'no approximate refresh while GPS is active')
  status = 'V'
  coords = { lat: 42.9, lon: -85.6, approx: false, at: 100 }
  assert.equal(flow.tap(false), false, 'no approximate refresh for a real GPS position')
  coords = null
  assert.equal(flow.tap(false), true, 'no position: ask for an approximate one')
  assert.deepEqual(calls[1], { reloadOnFail: false, force: true })
})

test('location flow: old approximate position refresh and stop', () => {
  const clock = fakeClock()
  const calls = []
  let status = 'V'
  let coords = { lat: 1, lon: 2, approx: true, at: 1000 }
  let now = 1000 + location.APPROX_MAX_AGE_MS - 1
  const flow = location.createLocationFlow({
    now: () => now,
    gpsStatus: () => status,
    getCoords: () => coords,
    requestApprox: (reloadOnFail, force) => {
      calls.push({ reloadOnFail, force })
      return true
    },
    schedule: clock.schedule,
    cancel: clock.cancel,
  })
  assert.equal(flow.refreshApprox(), false, 'a fresh approximate position is kept')
  now = 1000 + location.APPROX_MAX_AGE_MS
  assert.equal(flow.refreshApprox(), true, 'an old approximate position is refreshed')
  assert.deepEqual(calls, [{ reloadOnFail: false, force: false }])
  status = 'A'
  now += location.APPROX_MAX_AGE_MS
  assert.equal(flow.refreshApprox(), false, 'no refresh while GPS is active')
  status = 'V'
  coords = { lat: 1, lon: 2, approx: false, at: 0 }
  assert.equal(flow.refreshApprox(), false, 'no refresh for a real GPS position')

  const stopFlow = location.createLocationFlow({
    gpsStatus: () => 'V',
    getCoords: () => null,
    requestApprox: () => {
      calls.push('late')
      return true
    },
    schedule: clock.schedule,
    cancel: clock.cancel,
  })
  stopFlow.start()
  assert.equal(clock.count(), 1)
  stopFlow.stop()
  assert.equal(clock.count(), 0, 'stop clears the timer')
  stopFlow.start()
  assert.equal(clock.count(), 0, 'start does nothing after stop')
  assert.equal(calls.indexOf('late'), -1)
})

test('location flow: onDone runs when the wait ends with no request', () => {
  const clock = fakeClock()
  let done = 0
  const flow = location.createLocationFlow({
    gpsStatus: () => 'V',
    getCoords: () => ({ lat: 1, lon: 2, approx: false, at: 100 }),
    requestApprox: () => true,
    onDone: () => {
      done += 1
    },
    schedule: clock.schedule,
    cancel: clock.cancel,
  })
  flow.start()
  clock.fireNext()
  assert.equal(done, 1)
  assert.equal(clock.count(), 0)
})

test('location cache: a fresh approximate answer is reused for six hours', () => {
  const now = 1000000
  assert.equal(location.cacheIsFresh(null, now), false)
  assert.equal(location.cacheIsFresh({ lat: 1, lon: 2, at: now }, now), true)
  assert.equal(location.cacheIsFresh({ lat: 1, lon: 2, at: now }, now + location.APPROX_MAX_AGE_MS - 1), true)
  assert.equal(location.cacheIsFresh({ lat: 1, lon: 2, at: now }, now + location.APPROX_MAX_AGE_MS), false)
  assert.equal(location.cacheIsFresh({ lat: 0, lon: 0, at: now }, now), false)
  assert.equal(location.cacheIsFresh({ lat: 1, lon: 2, at: now + 1000 }, now), false)
})

// ------------------------------------------------------------- utils/text.js

test('shortForecast: cuts on a word and marks the cut', () => {
  assert.equal(textUtil.shortForecast('Mostly Cloudy', 22), 'Mostly Cloudy')
  const cut = textUtil.shortForecast('Chance Rain Showers Then Mostly Cloudy', 22)
  assert.ok(cut.length <= 22)
  assert.ok(cut.endsWith('…'))
  assert.equal(cut, 'Chance Rain Showers…')
  assert.equal(textUtil.shortForecast('  Sunny   skies ', 22), 'Sunny skies')
})

test('splitDayText: each day label starts a new section', () => {
  const sections = textUtil.splitDayText('Rain before noon. Tonight: Snow. Wednesday: Sun.')
  assert.deepEqual(sections, [
    { label: '', text: 'Rain before noon.' },
    { label: 'Tonight:', text: 'Snow.' },
    { label: 'Wednesday:', text: 'Sun.' },
  ])
  assert.deepEqual(textUtil.splitDayText('Sunny all day.'), [])
  assert.deepEqual(textUtil.splitDayText(''), [])
})
