// A deterministic long forecast text for checking the multi-page text view in
// the simulator. Open page/text with params { index: 0, fixture: 'long' }.
// Real NWS texts are usually shorter than one page, so they do not show the
// page counter and the Next/Done buttons.
const LONG_TEXT =
  'Rain and snow showers before noon, then rain and snow showers likely between noon and 4pm, then a chance of snow showers after 4pm. Patchy fog before 10am. High near 36. Breezy, with a north wind 18 to 26 mph, with gusts as high as 40 mph. Chance of precipitation is 90%. New snow accumulation of less than one inch possible. ' +
  'Tonight: A chance of snow showers before 8pm, then a slight chance of snow showers between 8pm and 11pm. Patchy blowing snow before 11pm. Mostly cloudy, with a low around 22. North wind 18 to 24 mph, with gusts as high as 38 mph. Chance of precipitation is 50%. ' +
  'Wednesday: Partly sunny, with a high near 31. Northwest wind 11 to 16 mph, with gusts as high as 26 mph. Wednesday Night: Partly cloudy, with a low around 19. Northwest wind 6 to 10 mph. ' +
  'Thursday: A slight chance of snow after 1pm. Partly sunny, with a high near 34. Chance of precipitation is 20%. Thursday Night: A chance of snow, mainly after 1am. Mostly cloudy, with a low around 25. Chance of precipitation is 40%. ' +
  'Friday: A chance of snow before 1pm, then a chance of rain and snow. Mostly cloudy, with a high near 38. Chance of precipitation is 50%. Friday Night: A chance of rain and snow before midnight, then a chance of snow. Mostly cloudy, with a low around 27. Chance of precipitation is 40%. ' +
  'Saturday: A chance of snow before 11am, then a chance of rain and snow. Partly sunny, with a high near 41. Chance of precipitation is 30%. Saturday Night: Partly cloudy, with a low around 28. ' +
  'Sunday: Mostly sunny, with a high near 45. Sunday Night: Partly cloudy, with a low around 31. Monday: A chance of rain. Mostly cloudy, with a high near 48. Chance of precipitation is 40%.'

const LONG_DAY = {
  date: '2026-12-15',
  label: 'Tue',
  text: 'Rain And Snow Showers',
  detail: LONG_TEXT,
}

/** A fixture day by name, or null when the name is unknown. */
export function fixtureDay(name) {
  return name === 'long' ? LONG_DAY : null
}
