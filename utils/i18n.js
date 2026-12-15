// Screen text in English, German, Spanish and French.
//
// The language is a setting on the watch. Day names and month names are
// translated here too. Condition names ("Mostly Cloudy") come from the weather
// provider and stay in English.

export const LANGS = ['en', 'de', 'es', 'fr']

export const LANG_NAMES = { en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français' }

const WEEKDAYS = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  es: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
  fr: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
}

const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
  es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
  fr: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
}

const STRINGS = {
  en: {
    days7: '7 days',
    feels: 'Feels {v}°',
    hum: '{v}% hum',
    dew: 'Dew {v}°',
    rise: 'Rise {v}',
    set: 'Set {v}',
    uv: 'UV {v}',
    aqi: 'AQI {v}',
    hi: 'H {v}°',
    lo: 'L {v}°',
    rainPct: '{v}% rain',
    rainPctShort: '{v}%',
    maxWind: 'max {v} {u}',
    textMark: ' (text)',
    noTextMark: ' (no text)',
    updating: ' updating',
    ageMin: '{n} min',
    ageHour: '{n} h',
    rainNone: 'No rain in the next hour',
    rainNowAll: 'Rain now, for an hour or more',
    rainNowStops: 'Rain now, stops in about {n} min',
    rainIn: 'Rain in about {n} min',
    locating: 'Locating',
    waitingGps: 'Waiting for GPS',
    noData: 'No data',
    phoneOff: 'Offline',
    weatherErr: 'Error',
    nwsDown: 'NWS down',
    textTitle: 'NWS text forecast',
    textNone: 'NWS text not available',
    textPage: 'NWS text forecast {n}/{m}',
    textDayTitle: 'NWS text',
    back: 'Back',
    next: 'Next',
    done: 'Done',
    textFallback: '{text}. No detailed text from NWS for this day.',
    textFallbackNone: 'No detailed text from NWS for this day.',
    noForecast: 'No forecast yet. Open the main page once.',
    hoursTitle: 'Next 12 hours',
    nowLabel: 'Now',
    hoursEmpty: 'No hourly data yet.',
    menuTitle: 'Places and settings',
    useGps: 'Use my GPS',
    savePlace: 'Save this place',
    placeSaved: 'Place saved',
    clearPlaces: 'Clear saved places',
    language: 'Language',
    unitsLabel: 'Units',
    unitAuto: 'Auto',
    unitF: '°F, mph',
    unitC: '°C, km/h',
    textSize: 'Text size',
    sizeNormal: 'Normal',
    sizeLarge: 'Large',
  },
  de: {
    days7: '7 Tage',
    feels: 'Gefühlt {v}°',
    hum: '{v}% Luftf.',
    dew: 'Tau {v}°',
    rise: 'Auf {v}',
    set: 'Unt {v}',
    uv: 'UV {v}',
    aqi: 'AQI {v}',
    hi: 'H {v}°',
    lo: 'T {v}°',
    rainPct: '{v}% Regen',
    rainPctShort: '{v}%',
    maxWind: 'max {v} {u}',
    textMark: ' (Text)',
    noTextMark: ' (kein Text)',
    updating: ' wird geladen',
    ageMin: '{n} Min.',
    ageHour: '{n} Std.',
    rainNone: 'Kein Regen in der nächsten Stunde',
    rainNowAll: 'Regen, noch eine Stunde oder länger',
    rainNowStops: 'Regen, endet in etwa {n} Min.',
    rainIn: 'Regen in etwa {n} Min.',
    locating: 'Ort wird gesucht',
    waitingGps: 'Warte auf GPS',
    noData: 'Keine Daten',
    phoneOff: 'Offline',
    weatherErr: 'Fehler',
    nwsDown: 'NWS aus',
    textTitle: 'NWS-Textvorhersage',
    textNone: 'Kein NWS-Text',
    textPage: 'NWS-Text {n}/{m}',
    textDayTitle: 'NWS-Text',
    back: 'Zurück',
    next: 'Weiter',
    done: 'Fertig',
    textFallback: '{text}. Kein ausführlicher NWS-Text für diesen Tag.',
    textFallbackNone: 'Kein ausführlicher NWS-Text für diesen Tag.',
    noForecast: 'Noch keine Vorhersage. Öffne einmal die Hauptseite.',
    hoursTitle: 'Nächste 12 Stunden',
    nowLabel: 'Jetzt',
    hoursEmpty: 'Noch keine Stundendaten.',
    menuTitle: 'Orte und Einstellungen',
    useGps: 'Mein GPS nutzen',
    savePlace: 'Diesen Ort speichern',
    placeSaved: 'Ort gespeichert',
    clearPlaces: 'Gespeicherte Orte löschen',
    language: 'Sprache',
    unitsLabel: 'Einheiten',
    unitAuto: 'Auto',
    unitF: '°F, mph',
    unitC: '°C, km/h',
    textSize: 'Textgröße',
    sizeNormal: 'Normal',
    sizeLarge: 'Groß',
  },
  es: {
    days7: '7 días',
    feels: 'Sens. {v}°',
    hum: '{v}% hum',
    dew: 'Rocío {v}°',
    rise: 'Sale {v}',
    set: 'Pone {v}',
    uv: 'UV {v}',
    aqi: 'ICA {v}',
    hi: 'M {v}°',
    lo: 'm {v}°',
    rainPct: '{v}% lluvia',
    rainPctShort: '{v}%',
    maxWind: 'máx {v} {u}',
    textMark: ' (texto)',
    noTextMark: ' (sin texto)',
    updating: ' actualizando',
    ageMin: '{n} min',
    ageHour: '{n} h',
    rainNone: 'Sin lluvia en la próxima hora',
    rainNowAll: 'Lluvia ahora, una hora o más',
    rainNowStops: 'Lluvia ahora, para en unos {n} min',
    rainIn: 'Lluvia en unos {n} min',
    locating: 'Buscando ubicación',
    waitingGps: 'Esperando GPS',
    noData: 'Sin datos',
    phoneOff: 'Sin red',
    weatherErr: 'Error',
    nwsDown: 'Sin NWS',
    textTitle: 'Texto del NWS',
    textNone: 'Sin texto del NWS',
    textPage: 'Texto del NWS {n}/{m}',
    textDayTitle: 'Texto NWS',
    back: 'Atrás',
    next: 'Más',
    done: 'Fin',
    textFallback: '{text}. El NWS no da texto detallado para este día.',
    textFallbackNone: 'El NWS no da texto detallado para este día.',
    noForecast: 'Aún no hay pronóstico. Abre la página principal una vez.',
    hoursTitle: 'Próximas 12 horas',
    nowLabel: 'Ahora',
    hoursEmpty: 'Aún no hay datos por hora.',
    menuTitle: 'Lugares y ajustes',
    useGps: 'Usar mi GPS',
    savePlace: 'Guardar este lugar',
    placeSaved: 'Lugar guardado',
    clearPlaces: 'Borrar lugares guardados',
    language: 'Idioma',
    unitsLabel: 'Unidades',
    unitAuto: 'Auto',
    unitF: '°F, mph',
    unitC: '°C, km/h',
    textSize: 'Tamaño de texto',
    sizeNormal: 'Normal',
    sizeLarge: 'Grande',
  },
  fr: {
    days7: '7 jours',
    feels: 'Ressenti {v}°',
    hum: '{v}% hum',
    dew: 'Rosée {v}°',
    rise: 'Lever {v}',
    set: 'Coucher {v}',
    uv: 'UV {v}',
    aqi: 'IQA {v}',
    hi: 'H {v}°',
    lo: 'B {v}°',
    rainPct: '{v}% pluie',
    rainPctShort: '{v}%',
    maxWind: 'max {v} {u}',
    textMark: ' (texte)',
    noTextMark: ' (sans texte)',
    updating: ' mise à jour',
    ageMin: '{n} min',
    ageHour: '{n} h',
    rainNone: 'Pas de pluie dans l\'heure',
    rainNowAll: 'Pluie maintenant, une heure ou plus',
    rainNowStops: 'Pluie maintenant, fin dans {n} min',
    rainIn: 'Pluie dans environ {n} min',
    locating: 'Localisation',
    waitingGps: 'GPS en attente',
    noData: 'Pas de données',
    phoneOff: 'Hors ligne',
    weatherErr: 'Erreur',
    nwsDown: 'NWS absent',
    textTitle: 'Texte NWS',
    textNone: 'Texte NWS indisponible',
    textPage: 'Texte NWS {n}/{m}',
    textDayTitle: 'Texte NWS',
    back: 'Retour',
    next: 'Suivant',
    done: 'Fin',
    textFallback: '{text}. Pas de texte détaillé du NWS pour ce jour.',
    textFallbackNone: 'Pas de texte détaillé du NWS pour ce jour.',
    noForecast: 'Pas encore de prévision. Ouvrez la page principale une fois.',
    hoursTitle: '12 prochaines heures',
    nowLabel: 'Maintenant',
    hoursEmpty: 'Pas encore de données horaires.',
    menuTitle: 'Lieux et réglages',
    useGps: 'Utiliser mon GPS',
    savePlace: 'Enregistrer ce lieu',
    placeSaved: 'Lieu enregistré',
    clearPlaces: 'Effacer les lieux',
    language: 'Langue',
    unitsLabel: 'Unités',
    unitAuto: 'Auto',
    unitF: '°F, mph',
    unitC: '°C, km/h',
    textSize: 'Taille du texte',
    sizeNormal: 'Normale',
    sizeLarge: 'Grande',
  },
}

export function isLang(lang) {
  return LANGS.indexOf(lang) >= 0
}

/** Look up `key` in `lang`, fall back to English, then fill {name} places. */
export function t(lang, key, vars) {
  const table = STRINGS[lang] || STRINGS.en
  let text = table[key]
  if (text === undefined) text = STRINGS.en[key]
  if (text === undefined) text = key
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, name) => (vars[name] === undefined ? match : String(vars[name])))
}

/** Short weekday name of a 'YYYY-MM-DD' date, for example "Mon". */
export function weekdayName(date, lang) {
  const value = new Date(`${date}T12:00:00Z`)
  if (isNaN(value.getTime())) return ''
  const names = WEEKDAYS[lang] || WEEKDAYS.en
  return names[value.getUTCDay()]
}

/** Short month name, 1 = January. */
export function monthName(month, lang) {
  const names = MONTHS[lang] || MONTHS.en
  const name = names[Number(month) - 1]
  return name || ''
}

/** All keys of one language. The test uses this to compare the languages. */
export function keysOf(lang) {
  return Object.keys(STRINGS[lang] || {}).sort()
}
