# Change log

## 1.7.0

**Added**

- Next 24 hours on the hours page (was 12).
- 7-day temperature chart. Tap the high / low line on the main page.
- 15-minute rain amounts for the next hour on the More page.
- Day length and moon phase next to sunrise and sunset on the More page and the
  chart page.
- Widget: pick a saved place, show the next few hours, and choose the page that
  opens on a tap. Round and square screens use their own layout.
- Shortcut card for Zepp OS 3.0+: swipe left from the watchface and add it. It
  fills the card height and opens the chosen page on a tap.
- Warning severity filter (All, Moderate+, Severe+, Extreme), quiet hours and a
  **Test warning** button.
- Separate wind unit setting: Auto, mph, km/h, m/s or kn.
- Italian, Portuguese, Dutch and Japanese. The main screens, settings, warnings,
  new values, weather condition names and the long Help text are translated.
- High contrast theme and larger menu touch rows in Large text mode. Buttons
  are at least 44 px high.
- Background refresh interval: 30, 60 or 120 minutes.
- Last network error text and time on the Help page.
- Stale forecast note: the source line adds `(old data)` after 6 hours and
  keeps the age next to `Offline`.
- GitHub Actions workflow: tests and build on each push and pull request, the
  `.zab` package as an artifact, and a release asset for `v*` tags.
- Store privacy note in `store/PRIVACY.md`.

**Fixed**

- The main page feel temperature, humidity, dew point, sunrise, sunset, UV and
  air quality lines use a smaller text size when needed, so long translations
  no longer clip at the sides on the round screen.
- The shortcut card opens the page chosen in **Widget tap** on a tap.
- Help and text fallback pages fit long translations on round and square
  screens.

**Changed**

- The version number is 1.7.0, code 19.


- Every phone-side HTTPS request has an 8-second timeout and one retry.
  Client errors (4xx, except 429) are not repeated.
- The saved forecast uses the Refresh window for the main page, the widget and
  the background service.
- Tests cover the new helpers: warning filter, quiet hours, service timing,
  stale data, day length, moon phase, widget layout and text, wind units,
  eight languages and the high contrast theme.

## 1.6.0

**Added**

- Weather warnings while the app is closed. The new **Warnings** setting asks
  for the background permission and starts a watch service. The service asks the
  phone for a new forecast every 30 minutes, saves it for the app and the
  widget, and shows a notification for each new NWS warning. The notification
  opens the main page; the warning details are on the warnings page.
- Warnings page. Tap the warning line on the main page to see all active NWS
  warnings with severity, start and end time, area, full text and instructions.
  Long text uses pages with **Next**.
- **Use approximate position** action on the source line while the app searches
  for GPS. Tap it to skip a long indoor GPS wait and use the phone approximate
  position at once. A later GPS fix still replaces it.
- Weather condition names in German, Spanish and French. The main page, week
  list, text fallback, data page and widget use the selected language.
- **More** page in Large text mode. It shows every weather value that the large
  main page hides: feel temperature, humidity, dew point, sunrise, sunset, UV
  index, air quality, rain line and expected rain amount.
- Home-screen widget (`secondary-widget`). Swipe left from the watchface to see
  the place, current temperature, condition, high and low, today's rain chance
  and amount, the next rain chance, and the source time. Tap to open the app.
- Expected rain amount on week rows, hour rows, the More page and the widget.
  The value comes from Open-Meteo for both providers and shows in millimetres
  with °C or inches with °F.
- NWS night forecast on the text page. Each day shows the daytime text and the
  separate night text with labels, when NWS gives both.

**Fixed**

- The source line stays on one line in Large text mode on round and square
  screens. A long status or text mark uses a smaller text size instead of
  clipping at the edge. While a new forecast loads, the line shows only the
  source and `Updating`.

**Changed**

- The version number is 1.6.0, code 18.


- An old forecast refreshes by itself while the app stays open, and on resume.
  A failed automatic try waits 5 minutes before the next try.
- Week rows and hour rows show the rain chance and amount together.
- The main page warning line shows a count when more than one warning is active.
- Offline tests cover the new parsing, translations, rain amounts, alert
  details, automatic refresh helper, rain-chance helper and section paging.

## 1.5.4

**Added**

- Show `Locating...` while the app looks for a position. The dots move while
  the watch or phone finds the position. The line fits with no clipping.
- Save the last approximate position from the phone for 6 hours. The app
  uses it again when GPS fails, and a tap on the source line asks for a new
  approximate position.

**Changed**

- The version number is 1.5.4, code 17.

## 1.5.3

**Fixed**

- The release script restores the version files when `npm test` or
  `npm run build` fails, so a failed release does not leave half-bumped files
  in the working tree.

**Changed**

- The version number is 1.5.3, code 16.

## 1.5.2

**Added**

- City search with Open-Meteo geocoding. The letter grid page finds a city,
  saves it as a place and uses it for the forecast.
- Location permission check and request at start. A denied permission shows
  `Location off`, and the Help page shows the GPS status and permission code.
- An approximate position shows the city name from the IP geolocation answer
  and refreshes on resume when it is older than 6 hours.
- A release script: `npm run release -- <patch|minor|major|X.Y.Z>` updates the
  version files, runs the tests and build, commits, tags, pushes and publishes
  the GitHub release.

**Changed**

- The version number is 1.5.2, code 15.


- The watch location flow is in `utils/location.js` and has offline tests for
  the wait, the active GPS status, the fallback, the source line refresh and
  the timer stop.

**Fixed**

- The Help page uses smaller text sizes when needed, so long translations in
  German, French and Spanish still fit on the round 480 px screen with the new
  `~` line and location line.
- City search uses the page request helper, so the watch can send
  `GEOCODE_SEARCH` to the phone side.
- If the location permission dialog gives no answer after 30 seconds, the app
  uses the approximate position and the Help page shows `?` for the permission
  code. A later permission grant still starts GPS.

## 1.5.1

**Fixed**

- An approximate position is not requested while the GPS sensor is active. The
  app keeps waiting for a real GPS fix, and falls back only when GPS is
  unavailable or invalid.
- The phone side checks the response content type before it parses JSON, so an
  HTML error page counts as a service failure.
- A tap on the source line refreshes an approximate position together with the
  forecast.

**Changed**

- The version number is 1.5.1, code 14.

## 1.5.0

**Added**

- When GPS is unavailable or invalid, the app gets an approximate position
  from the phone internet address (IP geolocation). While the watch is still
  looking for GPS, the app waits for a real GPS fix. The place name   starts with `~` until a GPS fix replaces it.
- GPS latitude and longitude also accept the DMS object form that some
  firmware sends.

**Changed**

- The version number is 1.5.0, code 13.

## 1.4.2

**Changed**

- The NWS User-Agent contact is now `kd8ybj@gmail.com`.
- The store screens are redrawn with the current layout.
- The version number is 1.4.2, code 12.

## 1.4.1

**Fixed**

- Help and NWS text page buttons fit the 480 px round screen. The buttons are
  smaller on round screens, so the circle edge no longer cuts them.
- Long Help text in German, Spanish and French uses a smaller text size when
  needed, so the last line stays on screen.

**Changed**

- The version number is 1.4.1, code 11.

## 1.4.0

**Added**

- Help page in **Places and settings**. It explains the source line and the
  short status messages.
- Short messages after **Save this place**: `Place saved`,
  `Place already saved`, and `Limit of 5 places reached`.
- The NWS text page puts each day on a new line and shows the day name in bold.
  Long text still uses pages with **Next**.

**Fixed**

- The main page, week list, hours page and settings page fit 390 px square
  watches. The square target is 480 design units, and the square status bar is
  hidden.

**Changed**

- The README and the in-app Help page document the source labels and the short
  status messages.
- The version number is 1.4.0, code 10.

## 1.3.0

**Added**

- Rain line for the next hour on the main page, for example "Rain in about
  30 min" or "No rain in the next hour". The data comes from Open-Meteo.
- Next 12 hours page (time, temperature, rain chance). Tap the temperature on
  the main page to open it.
- Units setting: Auto (provider units), °F with mph, or °C with km/h. It covers
  the main page, the week list, the hours page and the history of saved data.
- Languages: English, German, Spanish and French. Day names and month names
  are in the same language. Condition names stay in English.
- Dew point and air quality (US AQI) on the main page. The air quality comes
  from the Open-Meteo air quality API.
- Saved places: save up to 5 places and switch between them and the GPS
  position. Tap the place name on the main page to open places and settings.
- Vibration when a new NWS warning appears that the last forecast did not
  have. The app must be open.
- The text page puts a long text on more than one page with a **Next** button,
  so no word is cut.
- Text size setting: Normal or Large. Large text gives bigger letters on the
  main page, the week list and the text page, with fewer lines on the main page.
- A forecast older than 30 minutes shows its age next to the source, for
  example `NWS+Open-Meteo · 2 h (text)`. Tap the source line for a new forecast.
  The source label of the combined NWS and Open-Meteo data is now
  `NWS+Open-Meteo` without spaces, so the line has room for the age.
- Offline tests for the forecast parsing, units, languages, text helpers and
  the text page split: `npm test`.

**Changed**

- The main page sunrise line joins the values with one space and ends with
  `AQI 42` when the air quality is known.
- The main page feel line ends with the dew point, for example `Dew 41°`.
- The version number is 1.3.0, code 9.

## 1.2.2

**Changed**

- The store screens show the `(text)` mark on the main screen and the
  `(no text)` mark on the alert screen, as the watch shows them. The week and
  empty screens did not change.

## 1.2.1

**Fixed**

- The text page takes its width, height and text sizes from the screen, so it
  fits a 390 px square watch as well as a 480 px round one. Before, its left
  edge and width were made for 480 px.

## 1.2.0

**Added**

- Tap a row in the week list to open the detailed NWS text forecast of that
  day. A **Back** button returns to the week list. The page uses a smaller text
  size for long texts, so a normal day forecast fits on one screen.
- Tap the condition name on the main page to open today's text forecast. The
  source line now ends with `(text)` or `(no text)`, so you know before you tap.
- A day without text opens the text page too. The page says "NWS text not
  available" and repeats the short condition, so a tap is never ignored.
- The phone side now keeps the `detailedForecast` of each NWS day in the
  forecast data, in the new `detail` field.

**Fixed**

- `app.json` now asks for `data:os.device.info`. Without it the new page could
  not start: `getDeviceInfo()` threw `PERMISSION DENIED`.
- `tools/patch-zml.mjs` renames one class field in `@zeppos/zml` that the watch
  JavaScript engine reads as a setter and rejects. `npm install` runs the
  script. Without the patch the simulator preview stops with
  `SyntaxError: invalid property name`.

**Changed**

- The NWS User-Agent now holds a real contact address, as the NWS asks.
- The text page uses the watch text wrap and a text size that fits the day, in
  place of a scroll list with hand-cut lines.

## 1.1.3

**Fixed**

- The condition name on the main page no longer runs off the screen. It is now
  cut in the same way as a week row name.

**Changed**

- One function shortens a condition name in both places. The main page keeps 22
  characters at 25 px (271 of its 340 px). A week row keeps 19 characters at 18
  px (165 of its 202 px).

## 1.1.2

**Changed**

- A condition name in a week row keeps 19 characters instead of 16, so names
  such as "Snow Showers Likely" show whole. A longer name still ends with a
  dot-dot-dot, for example "Scattered Snow…".

## 1.1.1

**Fixed**

- The week list fits the round 480 screen. Before, the round edge cut the first
  and last visible rows. The list is now narrower and starts lower, and it
  shows three rows at a time.
- A long condition name no longer runs into the wind. Names are cut to 16
  characters with a dot-dot-dot, for example "Scattered Snow…".

**Changed**

- The sunrise, sunset and UV line in each week row is 21 px instead of 18 px.
- The condition name and the wind are both 18 px.

## 1.1.0

**New**

- The main page shows sunrise, sunset and UV index for today.
- Every row in the week list shows sunrise, sunset and UV index for that day.
- The wind line shows the current wind and the top wind of the day.
- A new icon: a blue sky circle with a sun, a cloud and a lightning bolt. A
  240x240 copy with a transparent edge is in `store/` for the app store.

**Changed**

- A saved forecast under 30 minutes old is used again, with no new request. Long
  press the **7 days** button to force a new forecast.
- The source line shows the local time the forecast was saved.
- Week rows have three lines, so each row is taller.

**Fixed**

- The main page fits the round screen, and a two line weather alert no longer
  clips.
- Sunrise, sunset and UV now show when the US National Weather Service answers.
  The phone side takes those three values from Open-Meteo.

## 1.0.0

First version: seven day forecast from the US National Weather Service, with
Open-Meteo as the world-wide fallback.
