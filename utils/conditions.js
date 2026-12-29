// Weather condition names in English, German, Spanish and French.
// NWS and Open-Meteo send condition names in English. The screen shows them in
// the selected language. No imports on purpose, so tools/test.mjs can load it
// in Node.

const LANGS = ['de', 'es', 'fr']
const THEN = { de: ' dann ', es: ' luego ', fr: ' puis ' }

const TERMS = {
  // Single words
  and: { de: 'und', es: 'y', fr: 'et' },
  slight: { de: 'gering', es: 'ligera', fr: 'faible' },
  chance: { de: 'Vereinzelt', es: 'Probabilidad', fr: 'Risque' },
  likely: { de: 'Wahrscheinlich', es: 'Probable', fr: 'Probable' },
  scattered: { de: 'Örtlich', es: 'Dispersos', fr: 'Épars' },
  isolated: { de: 'Vereinzelt', es: 'Aislados', fr: 'Isolés' },
  numerous: { de: 'Zahlreich', es: 'Numerosos', fr: 'Nombreux' },
  widespread: { de: 'Verbreitet', es: 'Generalizados', fr: 'Généralisés' },
  patchy: { de: 'Örtlich', es: 'Dispersa', fr: 'Localisé' },
  areas: { de: 'Gebietsweise', es: 'Por zonas', fr: 'Par endroits' },
  blowing: { de: 'Verweht', es: 'Arrastrada', fr: 'Soulevée' },
  dense: { de: 'Dicht', es: 'Densa', fr: 'Dense' },
  light: { de: 'Leicht', es: 'Ligera', fr: 'Faible' },
  heavy: { de: 'Stark', es: 'Fuerte', fr: 'Forte' },
  rain: { de: 'Regen', es: 'Lluvia', fr: 'Pluie' },
  snow: { de: 'Schnee', es: 'Nieve', fr: 'Neige' },
  showers: { de: 'Schauer', es: 'Chubascos', fr: 'Averses' },
  drizzle: { de: 'Nieselregen', es: 'Llovizna', fr: 'Bruine' },
  freezing: { de: 'Gefrierend', es: 'Helada', fr: 'Verglaçant' },
  fog: { de: 'Nebel', es: 'Niebla', fr: 'Brouillard' },
  haze: { de: 'Dunst', es: 'Calima', fr: 'Brume' },
  smoke: { de: 'Rauch', es: 'Humo', fr: 'Fumée' },
  windy: { de: 'Windig', es: 'Ventoso', fr: 'Venté' },
  breezy: { de: 'Windig', es: 'Ventoso', fr: 'Venteux' },
  thunderstorms: { de: 'Gewitter', es: 'Tormentas', fr: 'Orages' },
  thunderstorm: { de: 'Gewitter', es: 'Tormenta', fr: 'Orage' },
  hail: { de: 'Hagel', es: 'Granizo', fr: 'Grêlons' },
  sleet: { de: 'Graupel', es: 'Aguanieve', fr: 'Grésil' },
  flurries: { de: 'Schneeflocken', es: 'Copos de nieve', fr: 'Flocons' },
  wintry: { de: 'Winterlich', es: 'Invernal', fr: 'Hivernal' },
  mix: { de: 'Mix', es: 'Mezcla', fr: 'Mélange' },
  unknown: { de: 'Unbekannt', es: 'Desconocido', fr: 'Inconnu' },
  mostly: { de: 'Überwiegend', es: 'Mayormente', fr: 'Plutôt' },
  partly: { de: 'Teilweise', es: 'Parcialmente', fr: 'Partiellement' },
  sunny: { de: 'Sonnig', es: 'Soleado', fr: 'Ensoleillé' },
  clear: { de: 'Klar', es: 'Despejado', fr: 'Dégagé' },
  cloudy: { de: 'Bewölkt', es: 'Nublado', fr: 'Nuageux' },
  overcast: { de: 'Bedeckt', es: 'Cubierto', fr: 'Couvert' },

  // Complete names and common NWS phrases
  'mostly clear': { de: 'Überwiegend klar', es: 'Mayormente despejado', fr: 'Plutôt dégagé' },
  'mostly sunny': { de: 'Überwiegend sonnig', es: 'Mayormente soleado', fr: 'Plutôt ensoleillé' },
  'mostly cloudy': { de: 'Überwiegend bewölkt', es: 'Mayormente nublado', fr: 'Plutôt nuageux' },
  'partly sunny': { de: 'Teilweise sonnig', es: 'Parcialmente soleado', fr: 'Partiellement ensoleillé' },
  'partly cloudy': { de: 'Teilweise bewölkt', es: 'Parcialmente nublado', fr: 'Partiellement nuageux' },
  'freezing rain': { de: 'Gefrierender Regen', es: 'Lluvia helada', fr: 'Pluie verglaçante' },
  'freezing drizzle': { de: 'Gefrierender Nieselregen', es: 'Llovizna helada', fr: 'Bruine verglaçante' },
  'rain showers': { de: 'Regenschauer', es: 'Chubascos de lluvia', fr: "Averses de pluie" },
  'snow showers': { de: 'Schneeschauer', es: 'Chubascos de nieve', fr: 'Averses de neige' },
  'snow grains': { de: 'Schneegriesel', es: 'Granos de nieve', fr: 'Grains de neige' },
  'rain and snow': { de: 'Regen und Schnee', es: 'Lluvia y nieve', fr: 'Pluie et neige' },
  'rain and snow showers': { de: 'Regen- und Schneeschauer', es: 'Chubascos de lluvia y nieve', fr: 'Averses de pluie et de neige' },
  'chance rain showers': { de: 'Vereinzelt Regenschauer', es: 'Probabilidad de chubascos', fr: "Risque d'averses" },
  'chance snow showers': { de: 'Vereinzelt Schneeschauer', es: 'Probabilidad de chubascos de nieve', fr: "Risque d'averses de neige" },
  'scattered rain showers': { de: 'Örtliche Regenschauer', es: 'Chubascos dispersos', fr: 'Averses éparses' },
  'scattered snow showers': { de: 'Örtliche Schneeschauer', es: 'Chubascos de nieve dispersos', fr: 'Averses de neige éparses' },
  'rain showers likely': { de: 'Wahrscheinlich Regenschauer', es: 'Probables chubascos', fr: "Averses de pluie probables" },
  'snow showers likely': { de: 'Wahrscheinlich Schneeschauer', es: 'Probables chubascos de nieve', fr: 'Averses de neige probables' },
  'slight chance rain showers': { de: 'Geringes Risiko für Regenschauer', es: 'Baja probabilidad de chubascos', fr: "Faible risque d'averses" },
  'slight chance snow showers': { de: 'Geringes Risiko für Schneeschauer', es: 'Baja probabilidad de chubascos de nieve', fr: "Faible risque d'averses de neige" },
  'chance rain': { de: 'Vereinzelt Regen', es: 'Probabilidad de lluvia', fr: 'Risque de pluie' },
  'chance snow': { de: 'Vereinzelt Schnee', es: 'Probabilidad de nieve', fr: 'Risque de neige' },
  'slight chance rain': { de: 'Geringes Risiko für Regen', es: 'Baja probabilidad de lluvia', fr: 'Faible risque de pluie' },
  'slight chance snow': { de: 'Geringes Risiko für Schnee', es: 'Baja probabilidad de nieve', fr: 'Faible risque de neige' },
  'rain likely': { de: 'Wahrscheinlich Regen', es: 'Lluvia probable', fr: 'Pluie probable' },
  'snow likely': { de: 'Wahrscheinlich Schnee', es: 'Nieve probable', fr: 'Neige probable' },
  'chance of rain': { de: 'Risiko für Regen', es: 'Probabilidad de lluvia', fr: 'Risque de pluie' },
  'chance of snow': { de: 'Risiko für Schnee', es: 'Probabilidad de nieve', fr: 'Risque de neige' },
  'chance of light rain': { de: 'Risiko für leichten Regen', es: 'Probabilidad de lluvia ligera', fr: 'Risque de pluie faible' },
  'slight chance light rain': { de: 'Geringes Risiko für leichten Regen', es: 'Baja probabilidad de lluvia ligera', fr: 'Faible risque de pluie faible' },
  'chance light rain': { de: 'Vereinzelt leichter Regen', es: 'Probabilidad de lluvia ligera', fr: 'Risque de pluie faible' },
  'slight chance light snow': { de: 'Geringes Risiko für leichten Schnee', es: 'Baja probabilidad de nieve ligera', fr: 'Faible risque de neige faible' },
  'chance light snow': { de: 'Vereinzelt leichter Schnee', es: 'Probabilidad de nieve ligera', fr: 'Risque de neige faible' },
  'showers and thunderstorms likely': { de: 'Wahrscheinlich Schauer und Gewitter', es: 'Probables chubascos y tormentas', fr: "Averses et orages probables" },
  'chance thunderstorms': { de: 'Vereinzelt Gewitter', es: 'Probabilidad de tormentas', fr: "Risque d'orages" },
  'scattered thunderstorms': { de: 'Örtliche Gewitter', es: 'Tormentas dispersas', fr: 'Orages épars' },
  'isolated thunderstorms': { de: 'Vereinzelte Gewitter', es: 'Tormentas aisladas', fr: 'Orages isolés' },
  'thunderstorms likely': { de: 'Wahrscheinlich Gewitter', es: 'Tormentas probables', fr: 'Orages probables' },
  'showers and thunderstorms': { de: 'Schauer und Gewitter', es: 'Chubascos y tormentas', fr: 'Averses et orages' },
  'chance showers and thunderstorms': { de: 'Vereinzelt Schauer und Gewitter', es: 'Probabilidad de chubascos y tormentas', fr: "Risque d'averses et d'orages" },
  'thunderstorm, hail': { de: 'Gewitter, Hagel', es: 'Tormenta, granizo', fr: 'Orage, grêlons' },
  'areas of fog': { de: 'Gebietsweise Nebel', es: 'Niebla por zonas', fr: 'Brouillard par endroits' },
  'patchy fog': { de: 'Örtlicher Nebel', es: 'Niebla dispersa', fr: 'Brouillard localisé' },
  'areas of dense fog': { de: 'Gebietsweise dichter Nebel', es: 'Niebla densa por zonas', fr: 'Brouillard dense par endroits' },
  'patchy dense fog': { de: 'Örtlicher dichter Nebel', es: 'Niebla densa dispersa', fr: 'Brouillard dense localisé' },
  'blowing snow': { de: 'Schneeverwehung', es: 'Nieve arrastrada', fr: 'Poudrerie' },
  'patchy blowing snow': { de: 'Örtliche Schneeverwehung', es: 'Nieve arrastrada dispersa', fr: 'Poudrerie localisée' },
  'areas of blowing snow': { de: 'Gebietsweise Schneeverwehung', es: 'Nieve arrastrada por zonas', fr: 'Poudrerie par endroits' },
  'wintry mix': { de: 'Winterlicher Mix', es: 'Mezcla invernal', fr: 'Mélange hivernal' },
  'light rain': { de: 'Leichter Regen', es: 'Lluvia ligera', fr: 'Pluie faible' },
  'heavy rain': { de: 'Starker Regen', es: 'Lluvia fuerte', fr: 'Forte pluie' },
  'light snow': { de: 'Leichter Schnee', es: 'Nieve ligera', fr: 'Neige faible' },
  'heavy snow': { de: 'Starker Schnee', es: 'Nieve fuerte', fr: 'Forte neige' },
  'light rain showers': { de: 'Leichte Regenschauer', es: 'Chubascos ligeros', fr: 'Averses faibles' },
  'slight chance of rain': { de: 'Geringes Risiko für Regen', es: 'Baja probabilidad de lluvia', fr: 'Faible risque de pluie' },
  'slight chance of snow': { de: 'Geringes Risiko für Schnee', es: 'Baja probabilidad de nieve', fr: 'Faible risque de neige' },
  'slight chance of rain showers': { de: 'Geringes Risiko für Regenschauer', es: 'Baja probabilidad de chubascos', fr: "Faible risque d'averses" },
  'slight chance of snow showers': { de: 'Geringes Risiko für Schneeschauer', es: 'Baja probabilidad de chubascos de nieve', fr: "Faible risque d'averses de neige" },
  'chance of showers': { de: 'Risiko für Schauer', es: 'Probabilidad de chubascos', fr: "Risque d'averses" },
  'chance of thunderstorms': { de: 'Risiko für Gewitter', es: 'Probabilidad de tormentas', fr: "Risque d'orages" },
  'chance of freezing rain': { de: 'Risiko für gefrierenden Regen', es: 'Probabilidad de lluvia helada', fr: 'Risque de pluie verglaçante' },
  'chance of sleet': { de: 'Risiko für Graupel', es: 'Probabilidad de aguanieve', fr: 'Risque de grésil' },
  'chance of drizzle': { de: 'Risiko für Nieselregen', es: 'Probabilidad de llovizna', fr: 'Risque de bruine' },
  'chance of flurries': { de: 'Risiko für Schneeflocken', es: 'Probabilidad de copos de nieve', fr: 'Risque de flocons' },
  'chance of wintry mix': { de: 'Risiko für winterlichen Mix', es: 'Probabilidad de mezcla invernal', fr: 'Risque de mélange hivernal' },
  'rain and sleet': { de: 'Regen und Graupel', es: 'Lluvia y aguanieve', fr: 'Pluie et grésil' },
  'rain and freezing rain': { de: 'Regen und gefrierender Regen', es: 'Lluvia y lluvia helada', fr: 'Pluie et pluie verglaçante' },
  'snow and freezing rain': { de: 'Schnee und gefrierender Regen', es: 'Nieve y lluvia helada', fr: 'Neige et pluie verglaçante' },
  'rain and snow likely': { de: 'Wahrscheinlich Regen und Schnee', es: 'Lluvia y nieve probables', fr: 'Pluie et neige probables' },
  'chance rain and snow': { de: 'Vereinzelt Regen und Schnee', es: 'Probabilidad de lluvia y nieve', fr: 'Risque de pluie et de neige' },
  'scattered rain and snow showers': { de: 'Örtliche Regen- und Schneeschauer', es: 'Chubascos dispersos de lluvia y nieve', fr: 'Averses éparses de pluie et de neige' },
  'slight chance rain and snow': { de: 'Geringes Risiko für Regen und Schnee', es: 'Baja probabilidad de lluvia y nieve', fr: 'Faible risque de pluie et de neige' },
  'partly sunny then chance rain showers': { de: 'Teilweise sonnig, dann vereinzelt Regenschauer', es: 'Parcialmente soleado, luego probabilidad de chubascos', fr: "Partiellement ensoleillé, puis risque d'averses" },
}

const PHRASE_LENGTHS = [5, 4, 3, 2, 1]

/** Translate a provider condition name into `lang`. English stays as it is. */
export function conditionText(text, lang) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (!clean || !lang || lang === 'en' || LANGS.indexOf(lang) < 0) return clean
  const parts = clean.split(/\s+then\s+/i)
  const translated = []
  for (const part of parts) {
    const value = translatePart(part.trim(), lang)
    if (value) translated.push(value)
  }
  return translated.join(THEN[lang]).trim()
}

function translatePart(part, lang) {
  if (!part) return ''
  const key = part.toLowerCase()
  if (TERMS[key]) return TERMS[key][lang]
  const words = key.split(' ').filter(Boolean)
  const out = []
  let index = 0
  while (index < words.length) {
    let found = false
    for (const size of PHRASE_LENGTHS) {
      if (index + size > words.length) continue
      const phrase = words.slice(index, index + size).join(' ')
      const entry = TERMS[phrase]
      if (entry) {
        out.push(entry[lang])
        index += size
        found = true
        break
      }
    }
    if (!found) {
      out.push(words[index])
      index += 1
    }
  }
  return out.join(' ').replace(/\s+/g, ' ').trim()
}

const SEVERITY = {
  minor: { de: 'Gering', es: 'Leve', fr: 'Mineure' },
  moderate: { de: 'Mäßig', es: 'Moderada', fr: 'Modérée' },
  severe: { de: 'Schwer', es: 'Grave', fr: 'Grave' },
  extreme: { de: 'Extrem', es: 'Extrema', fr: 'Extrême' },
  unknown: { de: 'Unbekannt', es: 'Desconocida', fr: 'Inconnue' },
}

/** NWS severity word in the selected language. */
export function severityText(value, lang) {
  const clean = String(value || '').trim()
  if (!clean || !lang || lang === 'en') return clean
  const entry = SEVERITY[clean.toLowerCase()]
  return entry ? entry[lang] || clean : clean
}
