// Weather condition names in German, Spanish, French, Italian, Portuguese,
// Dutch and Japanese. NWS and Open-Meteo send condition names in English. The
// screen shows them in the selected language. No imports on purpose, so
// tools/test.mjs can load it in Node.
//
// Each term lists translations in this order:
// German, Spanish, French, Italian, Portuguese, Dutch, Japanese.

const LANGS = ['de', 'es', 'fr', 'it', 'pt', 'nl', 'ja']
const THEN = [' dann ', ' luego ', ' puis ', ' poi ', ' depois ', ' en daarna ', '、のち']

const TERMS = {
  // Single words
  and: ['und', 'y', 'et', 'e', 'e', 'en', 'と'],
  slight: ['gering', 'ligera', 'faible', 'lieve', 'ligeira', 'kleine', 'わずかな'],
  chance: ['Vereinzelt', 'Probabilidad', 'Risque', 'Possibilità', 'Possibilidade', 'Kans', '可能性'],
  likely: ['Wahrscheinlich', 'Probable', 'Probable', 'Probabile', 'Provável', 'Waarschijnlijk', '可能性が高い'],
  scattered: ['Örtlich', 'Dispersos', 'Épars', 'Sparsi', 'Dispersos', 'Verspreid', '所々で'],
  isolated: ['Vereinzelt', 'Aislados', 'Isolés', 'Isolati', 'Isolados', 'Geïsoleerd', '局地的'],
  numerous: ['Zahlreich', 'Numerosos', 'Nombreux', 'Numerosi', 'Numerosos', 'Talrijk', '多数'],
  widespread: ['Verbreitet', 'Generalizados', 'Généralisés', 'Diffusi', 'Generalizados', 'Wijdverspreid', '広範囲'],
  patchy: ['Örtlich', 'Dispersa', 'Localisé', 'Locali', 'Localizado', 'Plaatselijk', '所々'],
  areas: ['Gebietsweise', 'Por zonas', 'Par endroits', 'A zone', 'Por zonas', 'Plaatselijk', '一部で'],
  blowing: ['Verweht', 'Arrastrada', 'Soulevée', 'Sollevata dal vento', 'Levantada pelo vento', 'Opwaaiend', '吹き付ける'],
  dense: ['Dicht', 'Densa', 'Dense', 'Fitta', 'Densa', 'Dichte', '濃い'],
  light: ['Leicht', 'Ligera', 'Faible', 'Debole', 'Leve', 'Lichte', '弱い'],
  heavy: ['Stark', 'Fuerte', 'Forte', 'Forte', 'Forte', 'Zware', '強い'],
  rain: ['Regen', 'Lluvia', 'Pluie', 'Pioggia', 'Chuva', 'Regen', '雨'],
  snow: ['Schnee', 'Nieve', 'Neige', 'Neve', 'Neve', 'Sneeuw', '雪'],
  showers: ['Schauer', 'Chubascos', 'Averses', 'Rovesci', 'Aguaceiros', 'Buien', 'にわか雨'],
  drizzle: ['Nieselregen', 'Llovizna', 'Bruine', 'Pioviggine', 'Chuvisco', 'Motregen', '霧雨'],
  freezing: ['Gefrierend', 'Helada', 'Verglaçant', 'Gelata', 'Gelada', 'Bevriezende', '着氷性の'],
  fog: ['Nebel', 'Niebla', 'Brouillard', 'Nebbia', 'Nevoeiro', 'Mist', '霧'],
  haze: ['Dunst', 'Calima', 'Brume', 'Foschia', 'Névoa', 'Nevel', 'もや'],
  smoke: ['Rauch', 'Humo', 'Fumée', 'Fumo', 'Fumo', 'Rook', '煙'],
  windy: ['Windig', 'Ventoso', 'Venté', 'Ventoso', 'Ventoso', 'Winderig', '風が強い'],
  breezy: ['Windig', 'Ventoso', 'Venteux', 'Brezzoso', 'Ventoso', 'Winderig', '風がやや強い'],
  thunderstorms: ['Gewitter', 'Tormentas', 'Orages', 'Temporali', 'Trovoadas', 'Onweersbuien', '雷雨'],
  thunderstorm: ['Gewitter', 'Tormenta', 'Orage', 'Temporale', 'Trovoada', 'Onweersbui', '雷雨'],
  hail: ['Hagel', 'Granizo', 'Grêlons', 'Grandine', 'Granizo', 'Hagel', 'ひょう'],
  sleet: ['Graupel', 'Aguanieve', 'Grésil', 'Nevischio', 'Água-neve', 'Natte sneeuw', 'みぞれ'],
  flurries: ['Schneeflocken', 'Copos de nieve', 'Flocons', 'Fiocchi di neve', 'Flocos de neve', 'Sneeuwvlagen', '小雪'],
  wintry: ['Winterlich', 'Invernal', 'Hivernal', 'Invernale', 'Invernal', 'Winters', '冬型の'],
  mix: ['Mix', 'Mezcla', 'Mélange', 'Misto', 'Mistura', 'Mix', '混合'],
  unknown: ['Unbekannt', 'Desconocido', 'Inconnu', 'Sconosciuto', 'Desconhecido', 'Onbekend', '不明'],
  mostly: ['Überwiegend', 'Mayormente', 'Plutôt', 'Prevalentemente', 'Predominantemente', 'Overwegend', 'おおむね'],
  partly: ['Teilweise', 'Parcialmente', 'Partiellement', 'Parzialmente', 'Parcialmente', 'Gedeeltelijk', '一部'],
  sunny: ['Sonnig', 'Soleado', 'Ensoleillé', 'Soleggiato', 'Soleado', 'Zonnig', '晴れ'],
  clear: ['Klar', 'Despejado', 'Dégagé', 'Sereno', 'Limpo', 'Helder', '快晴'],
  cloudy: ['Bewölkt', 'Nublado', 'Nuageux', 'Nuvoloso', 'Nublado', 'Bewolkt', '曇り'],
  overcast: ['Bedeckt', 'Cubierto', 'Couvert', 'Coperto', 'Encoberto', 'Betrokken', '厚い雲'],

  // Complete names and common NWS phrases
  'mostly clear': ['Überwiegend klar', 'Mayormente despejado', 'Plutôt dégagé', 'Prevalentemente sereno', 'Predominantemente limpo', 'Overwegend helder', 'おおむね晴れ'],
  'mostly sunny': ['Überwiegend sonnig', 'Mayormente soleado', 'Plutôt ensoleillé', 'Prevalentemente soleggiato', 'Predominantemente soleado', 'Overwegend zonnig', 'おおむね晴れ'],
  'mostly cloudy': ['Überwiegend bewölkt', 'Mayormente nublado', 'Plutôt nuageux', 'Prevalentemente nuvoloso', 'Predominantemente nublado', 'Overwegend bewolkt', 'おおむね曇り'],
  'partly sunny': ['Teilweise sonnig', 'Parcialmente soleado', 'Partiellement ensoleillé', 'Parzialmente soleggiato', 'Parcialmente soleado', 'Gedeeltelijk zonnig', '晴れ時々曇り'],
  'partly cloudy': ['Teilweise bewölkt', 'Parcialmente nublado', 'Partiellement nuageux', 'Parzialmente nuvoloso', 'Parcialmente nublado', 'Gedeeltelijk bewolkt', '晴れ時々曇り'],
  'freezing rain': ['Gefrierender Regen', 'Lluvia helada', 'Pluie verglaçante', 'Pioggia gelata', 'Chuva gelada', 'Bevriezende regen', '着氷性の雨'],
  'freezing drizzle': ['Gefrierender Nieselregen', 'Llovizna helada', 'Bruine verglaçante', 'Pioviggine gelata', 'Chuvisco gelado', 'Bevriezende motregen', '着氷性の霧雨'],
  'rain showers': ['Regenschauer', 'Chubascos de lluvia', 'Averses de pluie', 'Rovesci di pioggia', 'Aguaceiros', 'Regenbuien', 'にわか雨'],
  'snow showers': ['Schneeschauer', 'Chubascos de nieve', 'Averses de neige', 'Rovesci di neve', 'Aguaceiros de neve', 'Sneeuwbuien', 'にわか雪'],
  'snow grains': ['Schneegriesel', 'Granos de nieve', 'Grains de neige', 'Granuli di neve', 'Grãos de neve', 'Sneeuwkorrels', '雪の粒'],
  'rain and snow': ['Regen und Schnee', 'Lluvia y nieve', 'Pluie et neige', 'Pioggia e neve', 'Chuva e neve', 'Regen en sneeuw', '雨と雪'],
  'rain and snow showers': ['Regen- und Schneeschauer', 'Chubascos de lluvia y nieve', 'Averses de pluie et de neige', 'Rovesci di pioggia e neve', 'Aguaceiros de chuva e neve', 'Regen- en sneeuwbuien', '雨と雪のにわか降り'],
  'chance rain showers': ['Vereinzelt Regenschauer', 'Probabilidad de chubascos', "Risque d'averses", 'Possibilità di rovesci', 'Possibilidade de aguaceiros', 'Kans op regenbuien', 'にわか雨の可能性'],
  'chance snow showers': ['Vereinzelt Schneeschauer', 'Probabilidad de chubascos de nieve', "Risque d'averses de neige", 'Possibilità di rovesci di neve', 'Possibilidade de aguaceiros de neve', 'Kans op sneeuwbuien', 'にわか雪の可能性'],
  'scattered rain showers': ['Örtliche Regenschauer', 'Chubascos dispersos', 'Averses éparses', 'Rovesci sparsi', 'Aguaceiros dispersos', 'Verspreide regenbuien', '所々でにわか雨'],
  'scattered snow showers': ['Örtliche Schneeschauer', 'Chubascos de nieve dispersos', 'Averses de neige éparses', 'Rovesci di neve sparsi', 'Aguaceiros de neve dispersos', 'Verspreide sneeuwbuien', '所々でにわか雪'],
  'rain showers likely': ['Wahrscheinlich Regenschauer', 'Probables chubascos', 'Averses de pluie probables', 'Probabili rovesci', 'Aguaceiros prováveis', 'Waarschijnlijk regenbuien', 'にわか雨の可能性が高い'],
  'snow showers likely': ['Wahrscheinlich Schneeschauer', 'Probables chubascos de nieve', 'Averses de neige probables', 'Probabili rovesci di neve', 'Aguaceiros de neve prováveis', 'Waarschijnlijk sneeuwbuien', 'にわか雪の可能性が高い'],
  'slight chance rain showers': ['Geringes Risiko für Regenschauer', 'Baja probabilidad de chubascos', "Faible risque d'averses", 'Lieve possibilità di rovesci', 'Ligeira possibilidade de aguaceiros', 'Kleine kans op regenbuien', 'にわか雨の可能性が低い'],
  'slight chance snow showers': ['Geringes Risiko für Schneeschauer', 'Baja probabilidad de chubascos de nieve', "Faible risque d'averses de neige", 'Lieve possibilità di rovesci di neve', 'Ligeira possibilidade de aguaceiros de neve', 'Kleine kans op sneeuwbuien', 'にわか雪の可能性が低い'],
  'chance rain': ['Vereinzelt Regen', 'Probabilidad de lluvia', 'Risque de pluie', 'Possibilità di pioggia', 'Possibilidade de chuva', 'Kans op regen', '雨の可能性'],
  'chance snow': ['Vereinzelt Schnee', 'Probabilidad de nieve', 'Risque de neige', 'Possibilità di neve', 'Possibilidade de neve', 'Kans op sneeuw', '雪の可能性'],
  'slight chance rain': ['Geringes Risiko für Regen', 'Baja probabilidad de lluvia', 'Faible risque de pluie', 'Lieve possibilità di pioggia', 'Ligeira possibilidade de chuva', 'Kleine kans op regen', '雨の可能性が低い'],
  'slight chance snow': ['Geringes Risiko für Schnee', 'Baja probabilidad de nieve', 'Faible risque de neige', 'Lieve possibilità di neve', 'Ligeira possibilidade de neve', 'Kleine kans op sneeuw', '雪の可能性が低い'],
  'rain likely': ['Wahrscheinlich Regen', 'Lluvia probable', 'Pluie probable', 'Probabile pioggia', 'Chuva provável', 'Waarschijnlijk regen', '雨の可能性が高い'],
  'snow likely': ['Wahrscheinlich Schnee', 'Nieve probable', 'Neige probable', 'Probabile neve', 'Neve provável', 'Waarschijnlijk sneeuw', '雪の可能性が高い'],
  'chance of rain': ['Risiko für Regen', 'Probabilidad de lluvia', 'Risque de pluie', 'Possibilità di pioggia', 'Possibilidade de chuva', 'Kans op regen', '雨の可能性'],
  'chance of snow': ['Risiko für Schnee', 'Probabilidad de nieve', 'Risque de neige', 'Possibilità di neve', 'Possibilidade de neve', 'Kans op sneeuw', '雪の可能性'],
  'chance of light rain': ['Risiko für leichten Regen', 'Probabilidad de lluvia ligera', 'Risque de pluie faible', 'Possibilità di pioggia debole', 'Possibilidade de chuva leve', 'Kans op lichte regen', '弱い雨の可能性'],
  'slight chance light rain': ['Geringes Risiko für leichten Regen', 'Baja probabilidad de lluvia ligera', 'Faible risque de pluie faible', 'Lieve possibilità di pioggia debole', 'Ligeira possibilidade de chuva leve', 'Kleine kans op lichte regen', '弱い雨の可能性が低い'],
  'chance light rain': ['Vereinzelt leichter Regen', 'Probabilidad de lluvia ligera', 'Risque de pluie faible', 'Possibilità di pioggia debole', 'Possibilidade de chuva leve', 'Kans op lichte regen', '弱い雨の可能性'],
  'slight chance light snow': ['Geringes Risiko für leichten Schnee', 'Baja probabilidad de nieve ligera', 'Faible risque de neige faible', 'Lieve possibilità di neve debole', 'Ligeira possibilidade de neve leve', 'Kleine kans op lichte sneeuw', '弱い雪の可能性が低い'],
  'chance light snow': ['Vereinzelt leichter Schnee', 'Probabilidad de nieve ligera', 'Risque de neige faible', 'Possibilità di neve debole', 'Possibilidade de neve leve', 'Kans op lichte sneeuw', '弱い雪の可能性'],
  'showers and thunderstorms likely': ['Wahrscheinlich Schauer und Gewitter', 'Probables chubascos y tormentas', 'Averses et orages probables', 'Probabili rovesci e temporali', 'Aguaceiros e trovoadas prováveis', 'Waarschijnlijk buien en onweer', 'にわか雨と雷雨の可能性が高い'],
  'chance thunderstorms': ['Vereinzelt Gewitter', 'Probabilidad de tormentas', "Risque d'orages", 'Possibilità di temporali', 'Possibilidade de trovoadas', 'Kans op onweersbuien', '雷雨の可能性'],
  'scattered thunderstorms': ['Örtliche Gewitter', 'Tormentas dispersas', 'Orages épars', 'Temporali sparsi', 'Trovoadas dispersas', 'Verspreide onweersbuien', '所々で雷雨'],
  'isolated thunderstorms': ['Vereinzelte Gewitter', 'Tormentas aisladas', 'Orages isolés', 'Temporali isolati', 'Trovoadas isoladas', 'Geïsoleerde onweersbuien', '局地的な雷雨'],
  'thunderstorms likely': ['Wahrscheinlich Gewitter', 'Tormentas probables', 'Orages probables', 'Probabili temporali', 'Trovoadas prováveis', 'Waarschijnlijk onweersbuien', '雷雨の可能性が高い'],
  'showers and thunderstorms': ['Schauer und Gewitter', 'Chubascos y tormentas', 'Averses et orages', 'Rovesci e temporali', 'Aguaceiros e trovoadas', 'Buien en onweersbuien', 'にわか雨と雷雨'],
  'chance showers and thunderstorms': ['Vereinzelt Schauer und Gewitter', 'Probabilidad de chubascos y tormentas', "Risque d'averses et d'orages", 'Possibilità di rovesci e temporali', 'Possibilidade de aguaceiros e trovoadas', 'Kans op buien en onweersbuien', 'にわか雨と雷雨の可能性'],
  'thunderstorm, hail': ['Gewitter, Hagel', 'Tormenta, granizo', 'Orage, grêlons', 'Temporale, grandine', 'Trovoada, granizo', 'Onweersbui, hagel', '雷雨、ひょう'],
  'areas of fog': ['Gebietsweise Nebel', 'Niebla por zonas', 'Brouillard par endroits', 'Nebbia a zone', 'Nevoeiro por zonas', 'Plaatselijke mist', '一部で霧'],
  'patchy fog': ['Örtlicher Nebel', 'Niebla dispersa', 'Brouillard localisé', 'Nebbia locale', 'Nevoeiro localizado', 'Plaatselijke mist', '所々で霧'],
  'areas of dense fog': ['Gebietsweise dichter Nebel', 'Niebla densa por zonas', 'Brouillard dense par endroits', 'Nebbia fitta a zone', 'Nevoeiro denso por zonas', 'Plaatselijk dichte mist', '一部で濃い霧'],
  'patchy dense fog': ['Örtlicher dichter Nebel', 'Niebla densa dispersa', 'Brouillard dense localisé', 'Nebbia fitta locale', 'Nevoeiro denso localizado', 'Plaatselijk dichte mist', '所々で濃い霧'],
  'blowing snow': ['Schneeverwehung', 'Nieve arrastrada', 'Poudrerie', 'Neve sollevata dal vento', 'Neve levantada pelo vento', 'Opwaaiende sneeuw', '吹雪'],
  'patchy blowing snow': ['Örtliche Schneeverwehung', 'Nieve arrastrada dispersa', 'Poudrerie localisée', 'Neve sollevata dal vento a zone', 'Neve levantada pelo vento localizada', 'Plaatselijk opwaaiende sneeuw', '所々で吹雪'],
  'areas of blowing snow': ['Gebietsweise Schneeverwehung', 'Nieve arrastrada por zonas', 'Poudrerie par endroits', 'Neve sollevata dal vento a zone', 'Neve levantada pelo vento por zonas', 'Plaatselijk opwaaiende sneeuw', '一部で吹雪'],
  'wintry mix': ['Winterlicher Mix', 'Mezcla invernal', 'Mélange hivernal', 'Misto invernale', 'Mistura invernal', 'Winterse mix', '冬型の混合降水'],
  'light rain': ['Leichter Regen', 'Lluvia ligera', 'Pluie faible', 'Pioggia debole', 'Chuva leve', 'Lichte regen', '弱い雨'],
  'heavy rain': ['Starker Regen', 'Lluvia fuerte', 'Forte pluie', 'Pioggia forte', 'Chuva forte', 'Zware regen', '強い雨'],
  'light snow': ['Leichter Schnee', 'Nieve ligera', 'Neige faible', 'Neve debole', 'Neve leve', 'Lichte sneeuw', '弱い雪'],
  'heavy snow': ['Starker Schnee', 'Nieve fuerte', 'Forte neige', 'Neve forte', 'Neve forte', 'Zware sneeuw', '強い雪'],
  'light rain showers': ['Leichte Regenschauer', 'Chubascos ligeros', 'Averses faibles', 'Rovesci deboli', 'Aguaceiros leves', 'Lichte regenbuien', '弱いにわか雨'],
  'slight chance of rain': ['Geringes Risiko für Regen', 'Baja probabilidad de lluvia', 'Faible risque de pluie', 'Lieve possibilità di pioggia', 'Ligeira possibilidade de chuva', 'Kleine kans op regen', '雨の可能性が低い'],
  'slight chance of snow': ['Geringes Risiko für Schnee', 'Baja probabilidad de nieve', 'Faible risque de neige', 'Lieve possibilità di neve', 'Ligeira possibilidade de neve', 'Kleine kans op sneeuw', '雪の可能性が低い'],
  'slight chance of rain showers': ['Geringes Risiko für Regenschauer', 'Baja probabilidad de chubascos', "Faible risque d'averses", 'Lieve possibilità di rovesci', 'Ligeira possibilidade de aguaceiros', 'Kleine kans op regenbuien', 'にわか雨の可能性が低い'],
  'slight chance of snow showers': ['Geringes Risiko für Schneeschauer', 'Baja probabilidad de chubascos de nieve', "Faible risque d'averses de neige", 'Lieve possibilità di rovesci di neve', 'Ligeira possibilidade de aguaceiros de neve', 'Kleine kans op sneeuwbuien', 'にわか雪の可能性が低い'],
  'chance of showers': ['Risiko für Schauer', 'Probabilidad de chubascos', "Risque d'averses", 'Possibilità di rovesci', 'Possibilidade de aguaceiros', 'Kans op buien', 'にわか雨の可能性'],
  'chance of thunderstorms': ['Risiko für Gewitter', 'Probabilidad de tormentas', "Risque d'orages", 'Possibilità di temporali', 'Possibilidade de trovoadas', 'Kans op onweersbuien', '雷雨の可能性'],
  'chance of freezing rain': ['Risiko für gefrierenden Regen', 'Probabilidad de lluvia helada', 'Risque de pluie verglaçante', 'Possibilità di pioggia gelata', 'Possibilidade de chuva gelada', 'Kans op bevriezende regen', '着氷性の雨の可能性'],
  'chance of sleet': ['Risiko für Graupel', 'Probabilidad de aguanieve', 'Risque de grésil', 'Possibilità di nevischio', 'Possibilidade de água-neve', 'Kans op natte sneeuw', 'みぞれの可能性'],
  'chance of drizzle': ['Risiko für Nieselregen', 'Probabilidad de llovizna', 'Risque de bruine', 'Possibilità di pioviggine', 'Possibilidade de chuvisco', 'Kans op motregen', '霧雨の可能性'],
  'chance of flurries': ['Risiko für Schneeflocken', 'Probabilidad de copos de nieve', 'Risque de flocons', 'Possibilità di fiocchi di neve', 'Possibilidade de flocos de neve', 'Kans op sneeuwvlagen', '小雪の可能性'],
  'chance of wintry mix': ['Risiko für winterlichen Mix', 'Probabilidad de mezcla invernal', 'Risque de mélange hivernal', 'Possibilità di misto invernale', 'Possibilidade de mistura invernal', 'Kans op winterse mix', '冬型の混合降水の可能性'],
  'rain and sleet': ['Regen und Graupel', 'Lluvia y aguanieve', 'Pluie et grésil', 'Pioggia e nevischio', 'Chuva e água-neve', 'Regen en natte sneeuw', '雨とみぞれ'],
  'rain and freezing rain': ['Regen und gefrierender Regen', 'Lluvia y lluvia helada', 'Pluie et pluie verglaçante', 'Pioggia e pioggia gelata', 'Chuva e chuva gelada', 'Regen en bevriezende regen', '雨と着氷性の雨'],
  'snow and freezing rain': ['Schnee und gefrierender Regen', 'Nieve y lluvia helada', 'Neige et pluie verglaçante', 'Neve e pioggia gelata', 'Neve e chuva gelada', 'Sneeuw en bevriezende regen', '雪と着氷性の雨'],
  'rain and snow likely': ['Wahrscheinlich Regen und Schnee', 'Lluvia y nieve probables', 'Pluie et neige probables', 'Probabile pioggia e neve', 'Chuva e neve prováveis', 'Waarschijnlijk regen en sneeuw', '雨と雪の可能性が高い'],
  'chance rain and snow': ['Vereinzelt Regen und Schnee', 'Probabilidad de lluvia y nieve', 'Risque de pluie et de neige', 'Possibilità di pioggia e neve', 'Possibilidade de chuva e neve', 'Kans op regen en sneeuw', '雨と雪の可能性'],
  'scattered rain and snow showers': ['Örtliche Regen- und Schneeschauer', 'Chubascos dispersos de lluvia y nieve', 'Averses éparses de pluie et de neige', 'Rovesci sparsi di pioggia e neve', 'Aguaceiros dispersos de chuva e neve', 'Verspreide regen- en sneeuwbuien', '所々で雨と雪のにわか降り'],
  'slight chance rain and snow': ['Geringes Risiko für Regen und Schnee', 'Baja probabilidad de lluvia y nieve', 'Faible risque de pluie et de neige', 'Lieve possibilità di pioggia e neve', 'Ligeira possibilidade de chuva e neve', 'Kleine kans op regen en sneeuw', '雨と雪の可能性が低い'],
  'partly sunny then chance rain showers': ['Teilweise sonnig, dann vereinzelt Regenschauer', 'Parcialmente soleado, luego probabilidad de chubascos', "Partiellement ensoleillé, puis risque d'averses", 'Parzialmente soleggiato, poi possibilità di rovesci', 'Parcialmente soleado, depois possibilidade de aguaceiros', 'Gedeeltelijk zonnig, daarna kans op regenbuien', '晴れ時々曇り、のちにわか雨の可能性'],
}

const PHRASE_LENGTHS = [5, 4, 3, 2, 1]

/** Translate a provider condition name into `lang`. English stays as it is. */
export function conditionText(text, lang) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  const index = LANGS.indexOf(lang)
  if (!clean || index < 0) return clean
  const parts = clean.split(/\s+then\s+/i)
  const translated = []
  for (const part of parts) {
    const value = translatePart(part.trim(), index)
    if (value) translated.push(value)
  }
  return translated.join(THEN[index]).trim()
}

function translatePart(part, index) {
  if (!part) return ''
  const key = part.toLowerCase()
  if (TERMS[key]) return TERMS[key][index]
  const words = key.split(' ').filter(Boolean)
  const out = []
  let at = 0
  while (at < words.length) {
    let found = false
    for (const size of PHRASE_LENGTHS) {
      if (at + size > words.length) continue
      const phrase = words.slice(at, at + size).join(' ')
      const entry = TERMS[phrase]
      if (entry) {
        out.push(entry[index])
        at += size
        found = true
        break
      }
    }
    if (!found) {
      out.push(words[at])
      at += 1
    }
  }
  return out.join(' ').replace(/\s+/g, ' ').trim()
}

const SEVERITY = {
  minor: ['Gering', 'Leve', 'Mineure', 'Minore', 'Menor', 'Klein', '軽度'],
  moderate: ['Mäßig', 'Moderada', 'Modérée', 'Moderato', 'Moderado', 'Matig', '中程度'],
  severe: ['Schwer', 'Grave', 'Grave', 'Grave', 'Grave', 'Ernstig', '重度'],
  extreme: ['Extrem', 'Extrema', 'Extrême', 'Estremo', 'Extremo', 'Extreem', '極度'],
  unknown: ['Unbekannt', 'Desconocida', 'Inconnue', 'Sconosciuto', 'Desconhecido', 'Onbekend', '不明'],
}

/** NWS severity word in the selected language. */
export function severityText(value, lang) {
  const clean = String(value || '').trim()
  const index = LANGS.indexOf(lang)
  if (!clean || index < 0) return clean
  const entry = SEVERITY[clean.toLowerCase()]
  return entry ? entry[index] : clean
}
