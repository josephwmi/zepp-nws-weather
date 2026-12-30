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
const location = await load('utils/location.js')
const conditions = await load('utils/conditions.js')
const widget = await load('utils/widget.js')
const theme = await load('utils/theme.js')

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
      detailedForecast: `Clear, with a low around ${30 + day}.`,
    })
  }
  const hourlyPeriods = []
  for (let hour = 0; hour < 26; hour += 1) {
    hourlyPeriods.push({
      startTime: `2026-12-15T${String((6 + hour) % 24).padStart(2, '0')}:00:00-06:00`,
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
    alerts: {
      features: [
        {
          properties: {
            event: 'Wind Advisory',
            severity: 'Minor',
            headline: 'Wind Advisory until 6 PM',
            description: 'North wind 25 mph.',
            instruction: 'Secure loose objects.',
            areaDesc: 'Topeka',
            expires: '2026-12-15T18:00:00-06:00',
            sent: '2026-12-15T10:00:00-06:00',
            onset: '2026-12-15T11:00:00-06:00',
            senderName: 'NWS Topeka KS',
          },
        },
      ],
    },
    lat: 39.0473,
    lon: -95.6752,
  }
}

function openMeteoFixture() {
  const times = []
  const temps = []
  const pops = []
  const rain = []
  for (let hour = 0; hour < 48; hour += 1) {
    const day = hour < 24 ? '15' : '16'
    times.push(`2026-12-${day}T${String(hour % 24).padStart(2, '0')}:00`)
    temps.push(8 + (hour % 24) / 2)
    pops.push(hour % 24 < 6 ? 5 : 40)
    rain.push(hour % 24 === 14 ? 0.5 : 0)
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
    },
    hourly: { time: times, temperature_2m: temps, precipitation_probability: pops, precipitation: rain },
    minutely_15: { precipitation: [0, 0, 0.44, 1.62, 2] },
    daily: {
      time: dates,
      weather_code: dates.map(() => 3),
      temperature_2m_max: dates.map(() => 10.2),
      temperature_2m_min: dates.map(() => 4.6),
      precipitation_probability_max: dates.map(() => 40),
      precipitation_sum: dates.map((_, index) => (index === 0 ? 2.4 : 0)),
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
      precipitation_sum: [1.5],
    },
    hourly: {
      time: ['2026-12-15T06:00', '2026-12-15T07:00'],
      precipitation: [0.2, 0.4],
    },
    minutely_15: { precipitation: [0, 0, 0.3, 1.1] },
  }
}

// ------------------------------------------------------------ forecast.js

test('normalizeNws: days, day and night detail, hours, dew point, alerts', () => {
  const data = forecast.normalizeNws(nwsFixture())
  assert.equal(data.source, 'nws')
  assert.equal(data.unit.temp, 'F')
  assert.equal(data.locationLabel, 'Topeka, KS')
  assert.equal(data.days.length, 7)
  assert.equal(data.days[0].detail, 'Sunny, with a high near 50.')
  assert.equal(data.days[0].nightDetail, 'Clear, with a low around 30.')
  assert.equal(data.days[1].detail, 'Sunny, with a high near 51.')
  assert.equal(data.days[1].nightDetail, 'Clear, with a low around 31.')
  assert.equal(data.days[0].rain, null)
  assert.equal(data.days[0].hi, 50)
  assert.equal(data.days[0].lo, 30)
  assert.equal(data.days[0].pop, 20)
  assert.equal(data.now.dewPoint, 34, '1 C is 34 F')
  assert.equal(data.hours.length, 24)
  assert.equal(data.hours[0].time, '06:00')
  assert.equal(data.hours[0].temp, 50)
  assert.equal(data.hours[0].pop, 10)
  assert.equal(data.hours[11].time, '17:00')
  assert.equal(data.hours[23].time, '05:00')
  assert.equal(data.nowcast, null)
  assert.equal(data.aqi, null)
  assert.deepEqual(data.alerts, [
    {
      event: 'Wind Advisory',
      severity: 'Minor',
      headline: 'Wind Advisory until 6 PM',
      description: 'North wind 25 mph.',
      instruction: 'Secure loose objects.',
      area: 'Topeka',
      expires: '2026-12-15T18:00:00-06:00',
      sent: '2026-12-15T10:00:00-06:00',
      onset: '2026-12-15T11:00:00-06:00',
    },
  ])
})

test('normalizeOpenMeteo: days, hours from the current hour, nowcast, dew point', () => {
  const data = forecast.normalizeOpenMeteo(openMeteoFixture(), 51.5072, -0.1276)
  assert.equal(data.source, 'open-meteo')
  assert.equal(data.unit.temp, 'C')
  assert.equal(data.locationLabel, '51.51, -0.13')
  assert.equal(data.days.length, 7)
  assert.equal(data.days[0].detail, '')
  assert.equal(data.days[0].nightDetail, '')
  assert.equal(data.days[0].hi, 10)
  assert.equal(data.days[0].lo, 5)
  assert.equal(data.days[0].rain, 2.4)
  assert.equal(data.now.temp, 9)
  assert.equal(data.now.feels, 7)
  assert.equal(data.now.dewPoint, 5)
  assert.equal(data.now.windDir, 'SW')
  assert.equal(data.hours.length, 24)
  assert.equal(data.hours[0].time, '14:00', 'starts at the current hour')
  assert.equal(data.hours[0].pop, 40)
  assert.equal(data.hours[0].rain, 0.5)
  assert.equal(data.hours[1].rain, 0)
  assert.equal(data.hours[11].time, '01:00', 'goes over midnight')
  assert.equal(data.hours[23].time, '13:00')
  assert.deepEqual(data.nowcast, [0, 0, 0.4, 1.6])
})

test('nowcastFrom and normalizeAqi give null for missing data', () => {
  assert.equal(forecast.nowcastFrom({}), null)
  assert.equal(forecast.nowcastFrom({ minutely_15: { precipitation: [] } }), null)
  assert.deepEqual(forecast.nowcastFrom({ minutely_15: { precipitation: [0.04, 0, 0.5, 3] } }), [0, 0, 0.5, 3])
  assert.deepEqual(forecast.nowcastFrom({ minutely_15: { precipitation: [-1, '0.26', ' ', 'bad'] } }), [0, 0.3, 0, 0])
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
  assert.equal(data.days[0].rain, 1.5, 'rain amount comes from Open-Meteo')
  assert.equal(data.hours[0].rain, 0.2, 'hour rain amount matches the start time')
  assert.equal(data.hours[1].rain, 0.4)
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
  assert.equal(data.hours.length, 24)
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

test('displayUnits: rain amount in millimetres with °C and inches with °F', () => {
  const c = units.displayUnits({ unit: { temp: 'C', wind: 'km/h' } }, 'auto')
  assert.equal(c.rain, 'mm')
  assert.equal(c.rainText(0.3), '0.3mm')
  assert.equal(c.rainText(3.24), '3.2mm')
  assert.equal(c.rainText(12.6), '13mm')
  assert.equal(c.rainText(0.05), '<0.1mm')
  assert.equal(c.rainText(0), '')
  assert.equal(c.rainText(null), '')
  const f = units.displayUnits({ unit: { temp: 'F', wind: 'mph' } }, 'auto')
  assert.equal(f.rain, 'in')
  assert.equal(f.rainText(25.4), '1in')
  assert.equal(f.rainText(50.8), '2in')
  assert.equal(f.rainText(30.5), '1.2in')
  assert.equal(f.rainText(2.54), '0.10in')
  assert.equal(f.rainText(0.1), '<0.01in')
})

test('displayUnits: separate wind units (mph, km/h, m/s, kn)', () => {
  const f = { unit: { temp: 'F', wind: 'mph' } }
  const c = { unit: { temp: 'C', wind: 'km/h' } }
  const ms = units.displayUnits(f, 'f', 'm/s')
  assert.equal(ms.wind, 'm/s')
  assert.equal(ms.speedOf(10), 4, '10 mph is about 4 m/s')
  const kn = units.displayUnits(c, 'c', 'kn')
  assert.equal(kn.wind, 'kn')
  assert.equal(kn.speedOf(100), 54, '100 km/h is about 54 kn')
  const mphFromC = units.displayUnits(c, 'c', 'mph')
  assert.equal(mphFromC.wind, 'mph')
  assert.equal(mphFromC.speedOf(16), 10)
  const auto = units.displayUnits(c, 'f', 'auto')
  assert.equal(auto.wind, 'mph', 'auto follows the temperature unit')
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
  assert.equal(i18n.t('it', 'days7'), '7 giorni')
  assert.equal(i18n.t('pt', 'days7'), '7 dias')
  assert.equal(i18n.t('nl', 'days7'), '7 dagen')
  assert.equal(i18n.t('ja', 'days7'), '7日間')
  assert.equal(i18n.t('en', 'hoursTitle'), 'Next 24 hours')
  assert.equal(i18n.t('ja', 'moonFull'), '満月')
  assert.equal(i18n.weekdayName('2026-12-15', 'ja'), '火')
  assert.equal(i18n.monthName(12, 'nl'), 'Dec')
  assert.equal(i18n.t('xx', 'days7'), '7 days', 'unknown language uses English')
  assert.equal(i18n.t('de', 'noSuchKey'), 'noSuchKey')
  assert.equal(i18n.t('en', 'ageMin', { n: 5 }), '5 min')
  assert.equal(i18n.t('de', 'aqi', { v: 42 }), 'AQI 42')
  assert.equal(i18n.t('it', 'textFallback', { text: 'Pioggia' }), 'Pioggia. Nessun testo dettagliato NWS per questo giorno.')
  assert.equal(i18n.t('pt', 'textFallbackNone'), 'Sem texto detalhado do NWS para este dia.')
  assert.equal(i18n.t('nl', 'helpSourceTitle'), 'Bronregel')
  assert.equal(i18n.t('ja', 'textFallback', { text: '雨' }), '雨。この日のNWSの詳細テキストはありません。')
})

test('conditionText and severityText: eight languages and English fallback', () => {
  assert.equal(conditions.conditionText('Mostly Cloudy', 'en'), 'Mostly Cloudy')
  assert.equal(conditions.conditionText('Mostly Cloudy', 'de'), 'Überwiegend bewölkt')
  assert.equal(conditions.conditionText('Mostly Cloudy', 'es'), 'Mayormente nublado')
  assert.equal(conditions.conditionText('Mostly Cloudy', 'fr'), 'Plutôt nuageux')
  assert.equal(conditions.conditionText('Mostly Cloudy', 'it'), 'Prevalentemente nuvoloso')
  assert.equal(conditions.conditionText('Mostly Cloudy', 'pt'), 'Predominantemente nublado')
  assert.equal(conditions.conditionText('Mostly Cloudy', 'nl'), 'Overwegend bewolkt')
  assert.equal(conditions.conditionText('Mostly Cloudy', 'ja'), 'おおむね曇り')
  assert.equal(conditions.conditionText('Chance Rain Showers Then Mostly Cloudy', 'ja'), 'にわか雨の可能性、のちおおむね曇り')
  assert.equal(conditions.conditionText('Scattered Snow Showers', 'es'), 'Chubascos de nieve dispersos')
  assert.equal(conditions.conditionText('Chance Rain Showers Then Mostly Cloudy', 'de'), 'Vereinzelt Regenschauer dann Überwiegend bewölkt')
  assert.equal(conditions.conditionText('Chance Rain Showers Then Mostly Cloudy', 'fr'), "Risque d'averses puis Plutôt nuageux")
  assert.equal(conditions.conditionText('Partly Sunny then Slight Chance Light Rain', 'de'), 'Teilweise sonnig dann Geringes Risiko für leichten Regen')
  assert.equal(conditions.conditionText('Rain And Snow Showers', 'de'), 'Regen- und Schneeschauer')
  assert.equal(conditions.conditionText('  Sunny   Skies ', 'de'), 'Sonnig skies')
  assert.equal(conditions.conditionText('', 'de'), '')
  assert.equal(conditions.severityText('Severe', 'de'), 'Schwer')
  assert.equal(conditions.severityText('Minor', 'es'), 'Leve')
  assert.equal(conditions.severityText('Moderate', 'fr'), 'Modérée')
  assert.equal(conditions.severityText('Severe', 'it'), 'Grave')
  assert.equal(conditions.severityText('Minor', 'pt'), 'Menor')
  assert.equal(conditions.severityText('Moderate', 'nl'), 'Matig')
  assert.equal(conditions.severityText('Extreme', 'ja'), '極度')
  assert.equal(conditions.severityText('Severe', 'en'), 'Severe')
  assert.equal(conditions.severityText('Other', 'de'), 'Other')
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

test('needsAutoRefresh: old forecast, retry wait after a failed try', () => {
  const now = 1000000000
  const fresh = 30 * 60 * 1000
  const retry = 5 * 60 * 1000
  assert.equal(format.needsAutoRefresh(null, now, fresh, 0, retry), false)
  assert.equal(format.needsAutoRefresh({ savedAt: now - 10 * 60000 }, now, fresh, 0, retry), false)
  assert.equal(format.needsAutoRefresh({ savedAt: now - fresh }, now, fresh, 0, retry), false)
  assert.equal(format.needsAutoRefresh({ savedAt: now - fresh - 1 }, now, fresh, 0, retry), true)
  assert.equal(format.needsAutoRefresh({ savedAt: now - fresh - 1 }, now, fresh, now - 60000, retry), false)
  assert.equal(format.needsAutoRefresh({ savedAt: now - fresh - 1 }, now, fresh, now - retry, retry), true)
})

test('nextRainChance: highest chance among the hours, or null', () => {
  assert.equal(format.nextRainChance(null), null)
  assert.equal(format.nextRainChance([]), null)
  assert.equal(format.nextRainChance([{ pop: 0, time: '12:00' }, { pop: null, time: '13:00' }]), null)
  assert.deepEqual(
    format.nextRainChance([
      { pop: 10, time: '13:00' },
      { pop: 65, time: '15:00' },
      { pop: 60, time: '16:00' },
    ]),
    { chance: 65, time: '15:00' },
  )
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

test('warnings: severity filter, quiet hours and service due', () => {
  const alerts = [
    { event: 'A', severity: 'Minor' },
    { event: 'B', severity: 'Moderate' },
    { event: 'C', severity: 'Severe' },
    { event: 'D', severity: 'Extreme' },
    { event: 'E', severity: '' },
  ]
  assert.equal(format.severityRank('minor'), 1)
  assert.equal(format.severityRank('Extreme'), 4)
  assert.equal(format.severityRank('other'), 0)
  assert.equal(format.alertsForLevel(alerts, 'any').length, 5)
  assert.deepEqual(format.alertsForLevel(alerts, 'moderate').map((a) => a.event), ['B', 'C', 'D'])
  assert.deepEqual(format.alertsForLevel(alerts, 'severe').map((a) => a.event), ['C', 'D'])
  assert.deepEqual(format.alertsForLevel(alerts, 'extreme').map((a) => a.event), ['D'])
  assert.deepEqual(
    format.newAlertEventsAtLevel({ alerts: [alerts[0], alerts[2]] }, { alerts }, 'severe'),
    ['D'],
    'a new Minor warning does not notify at Severe level',
  )

  const at = (hour) => new Date(2026, 0, 1, hour, 0, 0).getTime()
  assert.equal(format.inQuietHours(at(23), 'off'), false)
  assert.equal(format.inQuietHours(at(23), '22-7'), true)
  assert.equal(format.inQuietHours(at(2), '22-7'), true)
  assert.equal(format.inQuietHours(at(7), '22-7'), false)
  assert.equal(format.inQuietHours(at(12), '22-7'), false)
  assert.equal(format.inQuietHours(at(0), '0-7'), true)
  assert.equal(format.inQuietHours(at(6), '0-7'), true)
  assert.equal(format.inQuietHours(at(7), '0-7'), false)
  assert.equal(format.inQuietHours(at(8), '23-8'), false)
  assert.equal(format.inQuietHours(at(3), 'bad'), false)

  const now = 1000000000
  const old = { savedAt: now - 31 * 60000 }
  assert.equal(format.serviceDue(now, { alerts: false, refreshMin: 30 }, old, 0), false)
  assert.equal(format.serviceDue(now, { alerts: true, refreshMin: 30 }, { savedAt: now - 10 * 60000 }, 0), false)
  assert.equal(format.serviceDue(now, { alerts: true, refreshMin: 30 }, old, 0), true)
  assert.equal(format.serviceDue(now, { alerts: true, refreshMin: 60 }, old, 0), false, '60 min interval keeps a 31 min forecast')
  assert.equal(format.serviceDue(now, { alerts: true, refreshMin: 30 }, old, now - 60000), false, 'retry wait')
  assert.equal(format.serviceDue(now, { alerts: true, refreshMin: 30 }, old, now - format.SERVICE_RETRY_MS), true)
})

test('stale forecast, day length and moon phase', () => {
  const now = 1000000000
  assert.equal(format.isStale(now - 60000, now), false)
  assert.equal(format.isStale(now - format.STALE_MS, now), false)
  assert.equal(format.isStale(now - format.STALE_MS - 1, now), true)
  assert.equal(format.isStale(0, now), false)
  assert.equal(format.dayLengthMinutes('07:34', '17:01'), 567)
  assert.equal(format.dayLengthMinutes('17:01', '07:34'), 873, 'crosses midnight')
  assert.equal(format.dayLengthMinutes('bad', '17:01'), null)
  assert.equal(format.dayLengthMinutes('', ''), null)
  assert.equal(format.dayLengthText('07:34', '17:01', say), '9 h 27 min')
  assert.equal(format.dayLengthText('07:50', '08:00', say), '10 min')
  assert.equal(format.moonPhaseIndex(Date.UTC(2000, 0, 6, 18, 14)), 0)
  assert.equal(format.moonPhaseIndex(Date.UTC(2000, 0, 21, 6, 14)), 4, 'full moon')
  assert.equal(format.moonPhaseKey(Date.UTC(2000, 0, 6, 18, 14)), 'moonNew')
  assert.equal(format.moonPhaseIndex('bad'), -1)
  assert.equal(format.moonPhaseKey('bad'), '')
  assert.equal(format.nowcastSlots(null, (v) => String(v), '0'), '')
  assert.equal(format.nowcastSlots([0, 0.2, null, 1.1], (v) => (Number(v) > 0 ? `${v}mm` : ''), '0'), '0 · 0.2mm · 0 · 1.1mm')
})

test('widget layout: round and square differ, upcoming hours and tap page', () => {
  const round = widget.widgetLayout(480, 480)
  const square = widget.widgetLayout(390, 450)
  assert.equal(round.round, true)
  assert.equal(square.round, false)
  assert.notDeepEqual(round.box, square.box)
  assert.ok(round.rows.source.y + round.rows.source.h <= 480)
  assert.ok(square.rows.source.y + square.rows.source.h <= 450)
  const roundCard = widget.widgetLayout(480, 480, 279)
  const squareCard = widget.widgetLayout(390, 450, 270)
  assert.ok(roundCard.rows.source.y + roundCard.rows.source.h <= 279)
  assert.ok(squareCard.rows.source.y + squareCard.rows.source.h <= 270)
  for (const key of ['place', 'temp', 'cond', 'hilo', 'rain', 'hours', 'next', 'source']) {
    assert.ok(round.rows[key] && square.rows[key], `layout has ${key}`)
  }
  assert.equal(widget.upcomingHours([], () => 10, 'C', 3), '')
  assert.equal(
    widget.upcomingHours(
      [
        { time: '14:00', temp: 9.4, pop: 40 },
        { time: '15:00', temp: 10, pop: 20 },
        { time: '16:00', temp: 11, pop: null },
        { time: '17:00', temp: 12, pop: 5 },
      ],
      (v) => Math.round(v),
      'C',
      3,
    ),
    '14:00 9°C 40% · 15:00 10°C 20% · 16:00 11°C',
  )
  assert.equal(widget.widgetTapUrl('app'), 'page/index')
  assert.equal(widget.widgetTapUrl('days'), 'page/days')
  assert.equal(widget.widgetTapUrl('hours'), 'page/hours')
  assert.equal(widget.widgetTapUrl('alerts'), 'page/alerts')
  assert.equal(widget.widgetTapUrl('bad'), 'page/index')
})

test('theme: normal and high contrast colours', () => {
  const normal = theme.themeColors({ contrast: false })
  const high = theme.themeColors({ contrast: true })
  assert.equal(normal.bg, 0x0b1020)
  assert.equal(high.bg, 0x000000)
  assert.equal(high.white, 0xffffff)
  assert.equal(high.accent, 0xffff00)
  assert.equal(theme.themeColors(null).bg, 0x0b1020)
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

test('paginate: long text uses more than one page and keeps every word', () => {
  const long = Array.from({ length: 200 }, (_, i) => `word${i}`).join(' ')
  const measure = (text) => Math.ceil(text.length / 40) * 20
  const pages = layout.paginate(long, measure, 288)
  assert.ok(pages.length > 1, `pages: ${pages.length}`)
  assert.equal(pages.join(' '), long)
})

test('paginate: a word taller than the box still goes on its own page', () => {
  const measure = (text) => (text.length > 5 ? 100 : 10)
  const pages = layout.paginate('tiny enormouslylongword', measure, 50)
  assert.deepEqual(pages, ['tiny', 'enormouslylongword'])
})

test('paginateSections: keeps labels and every word across pages', () => {
  const sections = [
    { label: 'Day', text: 'one two three four five six seven eight' },
    { label: 'Night', text: 'nine ten eleven twelve' },
  ]
  const measure = (text) => Math.ceil((text.length || 1) / 12) * 10
  const pages = layout.paginateSections(sections, 60, measure, 10)
  assert.ok(pages.length > 1)
  const labels = []
  const words = []
  for (const page of pages) {
    for (const block of page.blocks) {
      if (block.type === 'label') labels.push(block.text)
      else words.push(block.text)
      assert.ok(block.y + block.height <= 60, `block fits: ${block.text}`)
    }
  }
  assert.deepEqual(labels, ['Day', 'Night'])
  assert.equal(words.join(' '), 'one two three four five six seven eight nine ten eleven twelve')
})

test('paginateSections: a wrapped label takes its full height', () => {
  const measure = (text) => Math.ceil((text.length || 1) / 10) * 10
  const pages = layout.paginateSections(
    [{ label: 'Long warning label here', text: 'one two three four five six seven eight' }],
    60,
    measure,
    10,
  )
  for (const page of pages) {
    for (const block of page.blocks) {
      assert.ok(block.y + block.height <= 60, `block fits: ${block.text}`)
    }
  }
  assert.equal(pages[0].blocks[0].height, 30)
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
