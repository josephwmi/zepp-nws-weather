/**
 * Weather request and normalisation helpers.
 *
 * This file has no imports on purpose: the phone companion (app-side) bundles it,
 * and tools/check-forecast.mjs loads it directly in Node to test the live APIs.
 *
 * Two providers, one output shape:
 *   { source, sourceLabel, locationLabel,
 *     unit: { temp, wind },
 *     now:  { temp, feels, humidity, dewPoint, windSpeed, windDir, text, isDay },
 *     hours: [ { time, temp, pop, rain } ], // up to 24 hours, from now on
 *     nowcast: [ mm, mm, mm, mm ] | null,   // rain per 15 min for the next 60 min
 *     aqi: number | null,                    // US air quality index, Open-Meteo
 *     days: [ { date, label, hi, lo, pop, rain, windSpeed, windDir, text, detail, nightDetail, sunrise, sunset, uv } ],
 *     alerts: [ { event, severity, headline, description, instruction, area, expires, sent, onset } ] }
 *
 * `hours` keeps the units of the provider, like `now` and `days`. The watch
 * converts them for the unit setting. `rain` is the expected rain amount in
 * millimetres, from Open-Meteo. NWS days and hours get it from the extra
 * Open-Meteo request.
 *
 * `detail` is the long NWS text forecast of the day, for example "Mostly cloudy,
 * with a high near 52. Southwest wind around 12 mph." `nightDetail` is the
 * separate NWS text forecast for that night. Only NWS gives them.
 * Open-Meteo days have empty `detail` and `nightDetail`.
 */

const NWS_BASE = 'https://api.weather.gov'
const OPEN_METEO_BASE = 'https://api.open-meteo.com/v1/forecast'
const AIR_QUALITY_BASE = 'https://air-quality-api.open-meteo.com/v1/air-quality'
const GEOCODING_BASE = 'https://geocoding-api.open-meteo.com/v1/search'
// Approximate location from the phone internet address, for when GPS fails.
const IP_GEO_URLS = ['https://ipwho.is/', 'https://get.geojs.io/v1/ip/geo.json']

// The NWS asks every caller to identify itself in the User-Agent header.
const USER_AGENT = 'ZeppWeather7d/1.7.0 (kd8ybj@gmail.com)'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function nwsHeaders() {
  return { 'User-Agent': USER_AGENT, Accept: 'application/geo+json' }
}

export function nwsPointsUrl(lat, lon) {
  return `${NWS_BASE}/points/${lat.toFixed(4)},${lon.toFixed(4)}`
}

export function nwsAlertsUrl(lat, lon) {
  return `${NWS_BASE}/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`
}

/** Open-Meteo gives sunrise, sunset, UV and the rain nowcast. NWS does not. */
export function openMeteoSunUrl(lat, lon) {
  const query = [
    'daily=sunrise,sunset,uv_index_max,precipitation_sum',
    'hourly=precipitation',
    'minutely_15=precipitation',
    'forecast_minutely_15=4',
    'timezone=auto',
    'forecast_days=7',
    `latitude=${lat.toFixed(4)}`,
    `longitude=${lon.toFixed(4)}`,
  ].join('&')
  return `${OPEN_METEO_BASE}?${query}`
}

export function openMeteoUrl(lat, lon) {
  const query = [
    'current=temperature_2m,relative_humidity_2m,apparent_temperature,dew_point_2m,is_day,weather_code,wind_speed_10m,wind_direction_10m',
    'hourly=temperature_2m,precipitation_probability,precipitation',
    'minutely_15=precipitation',
    'forecast_minutely_15=4',
    'daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,sunrise,sunset,uv_index_max',
    'timezone=auto',
    'forecast_days=7',
    `latitude=${lat.toFixed(4)}`,
    `longitude=${lon.toFixed(4)}`,
  ].join('&')
  return `${OPEN_METEO_BASE}?${query}`
}

/** Open-Meteo air quality gives the US air quality index (EPA scale). */
export function airQualityUrl(lat, lon) {
  const query = ['current=us_aqi', 'timezone=auto', `latitude=${lat.toFixed(4)}`, `longitude=${lon.toFixed(4)}`].join('&')
  return `${AIR_QUALITY_BASE}?${query}`
}

/** Ask NWS first. Use Open-Meteo when the point is outside the US or NWS fails. */
export async function fetchForecast(getJson, lat, lon) {
  const notes = []
  try {
    const point = await getJson(nwsPointsUrl(lat, lon), nwsHeaders())
    const props = (point && point.properties) || {}
    if (!props.forecast) throw new Error('no NWS grid for this point')

    const forecast = await getJson(props.forecast, nwsHeaders())
    let hourly = null
    let alerts = null
    try {
      if (props.forecastHourly) hourly = await getJson(props.forecastHourly, nwsHeaders())
    } catch (error) {
      hourly = null
    }
    try {
      alerts = await getJson(nwsAlertsUrl(lat, lon), nwsHeaders())
    } catch (error) {
      alerts = null
    }
    const data = normalizeNws({ point, forecast, hourly, alerts, lat, lon })
    // NWS has no sunrise, sunset, UV or rain nowcast. Fill those from Open-Meteo.
    // If that call fails, the NWS forecast is still good.
    try {
      const extra = await getJson(openMeteoSunUrl(lat, lon), {})
      if (mergeSunAndUv(data.days, extra) > 0) data.sourceLabel = 'NWS+Open-Meteo'
      mergeRain(data.days, data.hours, extra)
      data.nowcast = nowcastFrom(extra)
    } catch (error) {
      // Keep the NWS data as it is.
    }
    data.aqi = await airQualityOf(getJson, lat, lon)
    return data
  } catch (error) {
    notes.push(`NWS: ${error && error.message ? error.message : error}`)
  }

  const json = await getJson(openMeteoUrl(lat, lon), {})
  const data = normalizeOpenMeteo(json, lat, lon)
  data.note = notes.join('; ')
  data.aqi = await airQualityOf(getJson, lat, lon)
  return data
}

/** Latitude, longitude and city of an IP geolocation answer, or null. */
export function parseIpLocation(json) {
  if (!json || json.success === false) return null
  const lat = Number(json.latitude)
  const lon = Number(json.longitude)
  if (!isFinite(lat) || !isFinite(lon)) return null
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  if (lat === 0 && lon === 0) return null
  const city = typeof json.city === 'string' ? json.city.trim() : ''
  return { lat, lon, city }
}

/** Ask each IP geolocation service until one gives a position, or return null. */
export async function fetchApproxLocation(getJson) {
  for (const url of IP_GEO_URLS) {
    try {
      const location = parseIpLocation(await getJson(url, {}))
      if (location) return location
    } catch (error) {
      // Try the next service.
    }
  }
  return null
}

/** Open-Meteo city search URL. */
export function geocodingUrl(query, lang) {
  const params = [
    `name=${encodeURIComponent(String(query || '').trim())}`,
    'count=5',
    `language=${encodeURIComponent(String(lang || 'en'))}`,
    'format=json',
  ]
  return `${GEOCODING_BASE}?${params.join('&')}`
}

/** City search results: name, region, country code, coordinates and labels. */
export function normalizeGeocoding(json) {
  const results = json && Array.isArray(json.results) ? json.results : []
  const list = []
  for (const item of results) {
    const lat = Number(item.latitude)
    const lon = Number(item.longitude)
    if (!isFinite(lat) || !isFinite(lon)) continue
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) continue
    const name = String(item.name || '').trim()
    if (!name) continue
    const admin1 = String(item.admin1 || '').trim()
    const country = String(item.country_code || item.country || '').trim()
    const label = [name, country].filter(Boolean).join(', ')
    const labelText = [name, admin1, country].filter(Boolean).join(', ')
    list.push({ name, lat, lon, label, labelText })
    if (list.length >= 5) break
  }
  return list
}

export async function searchCities(getJson, query, lang) {
  const text = String(query || '').trim()
  if (!text) return []
  return normalizeGeocoding(await getJson(geocodingUrl(text, lang), {}))
}

export function normalizeNws(input) {
  const props = (input.point && input.point.properties) || {}
  const fc = (input.forecast && input.forecast.properties) || {}
  const periods = Array.isArray(fc.periods) ? fc.periods : []
  const days = []

  for (const period of periods) {
    const date = String(period.startTime || '').slice(0, 10)
    if (!date) continue
    let day = days.find((item) => item.date === date)
    if (!day) {
      day = {
        date,
        label: weekday(date),
        hi: null,
        lo: null,
        pop: null,
        rain: null,
        windSpeed: null,
        windDir: '',
        text: '',
        detail: '',
        nightDetail: '',
      }
      days.push(day)
    }
    const temp = numberOf(period.temperature)
    if (period.isDaytime) {
      if (temp !== null) day.hi = temp
      if (period.shortForecast) day.text = period.shortForecast
      day.windSpeed = windOf(period.windSpeed)
      day.windDir = period.windDirection || ''
      if (period.detailedForecast) day.detail = lineOf(period.detailedForecast)
    } else {
      if (temp !== null) day.lo = temp
      if (!day.text && period.shortForecast) day.text = period.shortForecast
      if (period.detailedForecast) day.nightDetail = lineOf(period.detailedForecast)
    }
    day.pop = higher(day.pop, probabilityOf(period))
  }

  const tomorrow = days.slice(0, 7)
  const now = nwsNow(input.hourly) || nwsNowFromDay(tomorrow[0])
  const place = props.relativeLocation && props.relativeLocation.properties

  return {
    source: 'nws',
    sourceLabel: 'NWS',
    locationLabel: place
      ? [place.city, place.state].filter(Boolean).join(', ')
      : `${input.lat.toFixed(2)}, ${input.lon.toFixed(2)}`,
    unit: { temp: 'F', wind: 'mph' },
    now,
    hours: hoursFromNws(input.hourly),
    nowcast: null,
    aqi: null,
    days: tomorrow,
    alerts: nwsAlerts(input.alerts),
  }
}

export function normalizeOpenMeteo(json, lat, lon) {
  const daily = json.daily || {}
  const current = json.current || {}
  const times = Array.isArray(daily.time) ? daily.time : []
  const days = []

  for (let index = 0; index < times.length && days.length < 7; index += 1) {
    days.push({
      date: times[index],
      label: weekday(times[index]),
      hi: numberOf(at(daily.temperature_2m_max, index)),
      lo: numberOf(at(daily.temperature_2m_min, index)),
      pop: numberOf(at(daily.precipitation_probability_max, index)),
      rain: rainAmountOf(at(daily.precipitation_sum, index)),
      windSpeed: numberOf(at(daily.wind_speed_10m_max, index)),
      windDir: '',
      text: wmoText(at(daily.weather_code, index)),
      detail: '',
      nightDetail: '',
      sunrise: clockOf(at(daily.sunrise, index)),
      sunset: clockOf(at(daily.sunset, index)),
      uv: numberOf(at(daily.uv_index_max, index)),
    })
  }

  const now = {
    temp: numberOf(current.temperature_2m),
    feels: numberOf(current.apparent_temperature),
    humidity: numberOf(current.relative_humidity_2m),
    dewPoint: numberOf(current.dew_point_2m),
    windSpeed: numberOf(current.wind_speed_10m),
    windDir: compassOf(current.wind_direction_10m),
    text: wmoText(current.weather_code),
    isDay: current.is_day !== 0,
  }

  return {
    source: 'open-meteo',
    sourceLabel: 'Open-Meteo',
    locationLabel: `${Number(json.latitude || lat).toFixed(2)}, ${Number(json.longitude || lon).toFixed(2)}`,
    unit: { temp: 'C', wind: 'km/h' },
    now,
    hours: hoursFromOpenMeteo(json),
    nowcast: nowcastFrom(json),
    aqi: null,
    days,
    alerts: [],
  }
}

/** Rain for the next four 15-minute slots from an Open-Meteo answer, or null. */
export function nowcastFrom(json) {
  const minutely = json && json.minutely_15
  const list = minutely && Array.isArray(minutely.precipitation) ? minutely.precipitation : null
  if (!list || !list.length) return null
  return list.slice(0, 4).map((value) => {
    const amount = rainAmountOf(value)
    return amount !== null && amount > 0 ? amount : 0
  })
}

/** US air quality index from an Open-Meteo air quality answer, or null. */
export function normalizeAqi(json) {
  const current = (json && json.current) || {}
  const value = Number(current.us_aqi)
  if (current.us_aqi === null || current.us_aqi === undefined || !isFinite(value)) return null
  return Math.round(value)
}

/** The air quality request is best effort: a failure gives null, not an error. */
async function airQualityOf(getJson, lat, lon) {
  try {
    return normalizeAqi(await getJson(airQualityUrl(lat, lon), {}))
  } catch (error) {
    return null
  }
}

/** Up to 24 hourly periods from the NWS hourly forecast. */
export function hoursFromNws(hourly) {
  const periods = hourly && hourly.properties && hourly.properties.periods
  if (!Array.isArray(periods)) return []
  return periods.slice(0, 24).map((period) => ({
    at: String(period.startTime || '').slice(0, 16),
    time: clockOf(period.startTime),
    temp: numberOf(period.temperature),
    pop: probabilityOf(period),
    rain: null,
  }))
}

/** Up to 24 hours from now from an Open-Meteo answer. */
export function hoursFromOpenMeteo(json) {
  const hourly = (json && json.hourly) || {}
  const times = Array.isArray(hourly.time) ? hourly.time : []
  const temps = Array.isArray(hourly.temperature_2m) ? hourly.temperature_2m : []
  const pops = Array.isArray(hourly.precipitation_probability) ? hourly.precipitation_probability : []
  const rain = Array.isArray(hourly.precipitation) ? hourly.precipitation : []
  const nowHour = String(((json && json.current) || {}).time || '').slice(0, 13)
  let start = 0
  if (nowHour) {
    for (let i = 0; i < times.length; i += 1) {
      if (String(times[i]).slice(0, 13) >= nowHour) {
        start = i
        break
      }
    }
  }
  const hours = []
  for (let i = start; i < times.length && hours.length < 24; i += 1) {
    hours.push({
      at: String(times[i]).slice(0, 16),
      time: String(times[i]).slice(11, 16),
      temp: numberOf(temps[i]),
      pop: numberOf(pops[i]),
      rain: rainAmountOf(rain[i]),
    })
  }
  return hours
}

/** Copy the rain amount of each day and hour into the forecast lists. */
export function mergeRain(days, hours, json) {
  const daily = (json && json.daily) || {}
  const dates = Array.isArray(daily.time) ? daily.time : []
  if (Array.isArray(days)) {
    for (const day of days) {
      const index = dates.indexOf(day.date)
      if (index < 0) continue
      const amount = rainAmountOf(at(daily.precipitation_sum, index))
      if (amount !== null) day.rain = amount
    }
  }
  const hourly = (json && json.hourly) || {}
  const times = Array.isArray(hourly.time) ? hourly.time : []
  const values = Array.isArray(hourly.precipitation) ? hourly.precipitation : []
  if (Array.isArray(hours) && times.length) {
    const byHour = {}
    for (let i = 0; i < times.length; i += 1) {
      const amount = rainAmountOf(values[i])
      if (amount !== null) byHour[String(times[i]).slice(0, 16)] = amount
    }
    for (const hour of hours) {
      if (hour.at && byHour[hour.at] !== undefined) hour.rain = byHour[hour.at]
    }
  }
}

/** Copy sunrise, sunset and UV of each date into the day list. */
export function mergeSunAndUv(days, json) {
  const daily = (json && json.daily) || {}
  const times = Array.isArray(daily.time) ? daily.time : []
  let filled = 0
  for (const day of days) {
    const index = times.indexOf(day.date)
    if (index < 0) continue
    const sunrise = clockOf(at(daily.sunrise, index))
    const sunset = clockOf(at(daily.sunset, index))
    const uv = numberOf(at(daily.uv_index_max, index))
    if (sunrise) {
      day.sunrise = sunrise
      filled += 1
    }
    if (sunset) day.sunset = sunset
    if (uv !== null) day.uv = uv
  }
  return filled
}

export function wmoText(code) {
  const value = Number(code)
  if (!isFinite(value)) return ''
  if (value === 0) return 'Clear'
  if (value === 1) return 'Mostly Clear'
  if (value === 2) return 'Partly Cloudy'
  if (value === 3) return 'Overcast'
  if (value === 45 || value === 48) return 'Fog'
  if (value >= 51 && value <= 55) return 'Drizzle'
  if (value === 56 || value === 57) return 'Freezing Drizzle'
  if (value >= 61 && value <= 65) return 'Rain'
  if (value === 66 || value === 67) return 'Freezing Rain'
  if (value >= 71 && value <= 75) return 'Snow'
  if (value === 77) return 'Snow Grains'
  if (value >= 80 && value <= 82) return 'Rain Showers'
  if (value === 85 || value === 86) return 'Snow Showers'
  if (value === 95) return 'Thunderstorm'
  if (value === 96 || value === 99) return 'Thunderstorm, Hail'
  return 'Unknown'
}

export function compassOf(degrees) {
  const value = Number(degrees)
  if (!isFinite(value)) return ''
  const points = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  return points[Math.round(((value % 360) / 22.5)) % 16]
}

function numberOf(value) {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') return Math.round(value)
  const found = String(value).match(/-?\d+(\.\d+)?/g)
  if (!found) return null
  return Math.round(Math.max.apply(null, found.map(Number)))
}

// Expected rain amount in millimetres, with one decimal place.
function rainAmountOf(value) {
  if (typeof value === 'string') value = value.trim()
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  if (!isFinite(number) || number < 0) return null
  return Math.round(number * 10) / 10
}

function windOf(value) {
  // "10 to 15 mph" - take the top of the range.
  return numberOf(value)
}

function probabilityOf(period) {
  return period.probabilityOfPrecipitation ? numberOf(period.probabilityOfPrecipitation.value) : null
}

// One line of text: NWS sends line breaks and padding inside the value.
function lineOf(value) {
  return String(value || '').replace(/\s+/g, ' ').trim()
}

function higher(a, b) {
  if (b === null) return a
  if (a === null) return b
  return Math.max(a, b)
}

function at(list, index) {
  return Array.isArray(list) ? list[index] : null
}

function clockOf(stamp) {
  const text = String(stamp || '')
  return text.length >= 16 ? text.slice(11, 16) : ''
}

function weekday(date) {
  const value = new Date(`${date}T12:00:00Z`)
  return isNaN(value.getTime()) ? String(date) : WEEKDAYS[value.getUTCDay()]
}

function nwsNow(hourly) {
  const periods = hourly && hourly.properties && hourly.properties.periods
  if (!Array.isArray(periods) || !periods.length) return null
  const period = periods[0]
  return {
    temp: numberOf(period.temperature),
    feels: numberOf(period.apparentTemperature),
    humidity: period.relativeHumidity ? numberOf(period.relativeHumidity.value) : null,
    // The NWS hourly dew point is always in degrees Celsius.
    dewPoint: fahrenheitOf(period.dewpoint ? period.dewpoint.value : null),
    windSpeed: windOf(period.windSpeed),
    windDir: period.windDirection || '',
    text: period.shortForecast || '',
    isDay: period.isDaytime !== false,
  }
}

function fahrenheitOf(celsius) {
  if (celsius === null || celsius === undefined || celsius === '') return null
  const value = Number(celsius)
  if (!isFinite(value)) return null
  return Math.round((value * 9) / 5 + 32)
}

function nwsNowFromDay(day) {
  if (!day) return null
  return {
    temp: day.hi,
    feels: null,
    humidity: null,
    dewPoint: null,
    windSpeed: day.windSpeed,
    windDir: day.windDir || '',
    text: day.text || '',
    isDay: true,
  }
}

function nwsAlerts(alerts) {
  const features = alerts && Array.isArray(alerts.features) ? alerts.features : []
  return features.map((feature) => {
    const props = (feature && feature.properties) || {}
    return {
      event: props.event || 'Alert',
      severity: props.severity || '',
      headline: lineOf(props.headline),
      description: lineOf(props.description),
      instruction: lineOf(props.instruction),
      area: lineOf(props.areaDesc),
      expires: props.expires || props.ends || '',
      sent: props.sent || '',
      onset: props.onset || '',
    }
  })
}
