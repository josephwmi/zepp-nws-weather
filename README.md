# Weather 7d — Zepp OS mini program

A seven day forecast for Amazfit watches (Zepp OS 3.0 and later).

* It reads your GPS position on the watch. At the first start the app checks
  the location permission and asks for it when needed. While the watch is still
  looking for GPS, the app waits for a real GPS fix. If GPS is unavailable or
  invalid, the phone gets an approximate position from its internet connection
  (IP address). The place name then starts with `~` and shows the city name
  when it is known. A later GPS fix replaces the approximate position. While
  the app looks for a position, the screen shows `Locating` with moving
  dots. Tap the source line text `Use approximate position` during a GPS
  search to skip the wait and use the approximate position at once.
* It asks the US National Weather Service (NWS) for the forecast. NWS is the
  official source inside the United States.
* If the position is outside the US, or NWS fails, it uses Open-Meteo. Open-Meteo
  covers the whole world.
* The main page shows the current conditions and today's high, low and rain
  chance, the wind, the feel temperature, the humidity, the sunrise, the sunset
  and   the UV index. The **7 days** button opens the full week list. Each week row
  shows the day, high and low, rain chance and expected rain amount, weather,
  wind, sunrise, sunset and UV index.
* Tap the condition name on the main page to read today's detailed NWS text
  forecast, for example "Mostly cloudy, with a high near 52. Southwest wind
  around 12 mph." The source line ends with `(text)` or `(no text)`, so you know
  before you tap. The same text opens from a tap on a week row.
* Each NWS day shows the daytime text and the separate night text, with `Day`
  and `Night` labels. A day with only night text shows the night text.
* This text comes from NWS only. A day without text opens a page that says
  "NWS text not available", so the tap is never ignored.
* The main page also shows the dew point and the air quality (US AQI), and a
  rain line for the next hour, for example "Rain in about 30 min" or "No rain
  in the next hour". The rain line gives its place to a weather warning.
* Tap the temperature on the main page to open the next 24 hours: time,
  temperature, rain chance and expected rain amount for each hour.
* Tap the high / low line on the main page to open a 7-day temperature chart.
  The chart also shows the day length and the moon phase. The **More** page
  shows the 15-minute rain amounts for the next hour, the day length and the
  moon phase next to the sunrise and sunset values.
* Tap the place name on the main page to open **Places and settings**:
  - **Use my GPS** follows the watch position again.
  - **Find a city**: type a city name on the letter grid, pick a result, and the
    app saves it as a place and uses it. City search uses the Open-Meteo
    geocoding service.
  - **Save this place** stores the current place. You can save up to 5 places.
    The page shows `Place saved`, `Place already saved` for the same position,
    or `Limit of 5 places reached` when five places exist. Tap a saved place
    to use it instead of the GPS. **Clear saved places** removes them all.
  - **Language**: English, German, Spanish, French, Italian, Portuguese, Dutch
    or Japanese. Day names, month names, screen text, weather condition names
    and the long Help text follow the language. Long NWS text stays in English.
  - **Units**: Auto keeps the units of the provider (°F from NWS, °C from
    Open-Meteo). The other choices are °F or °C. **Wind** chooses the wind unit
    separately: Auto (mph with °F, km/h with °C), mph, km/h, m/s or kn.
  - **Text size**: Normal or Large. Large text gives bigger letters on the main
    page, the week list and the text page, with fewer lines on the main page.
    In Large mode the main page has a **More** button that opens all weather
    data: feel temperature, humidity, dew point, sunrise, sunset, day length,
    moon phase, UV index, air quality, rain line and 15-minute rain amounts.
    **Contrast** switches to a high contrast theme (black, white, yellow).
    Touch rows and buttons are at least 44 px high in Large mode.
  - **Refresh**: chooses how often the background service gets a new forecast:
    30, 60 or 120 minutes. The main page and the widget also use this window
    for the saved forecast, and the source line says `(old data)` after 6 hours.
  - **Widget place** and **Widget tap**: choose which saved place the widget
    shows (or the current place), and which page opens when the widget is
    tapped: the app, the 7-day list, the hours page or the warnings page.
  - **Warnings**: starts or stops background warnings while the app is closed.
    It asks for the background permission. The watch service gets a new
    forecast through the phone on the Refresh interval and shows a notification
    for each new NWS warning. The notification opens the app.
  - **Alert level**: All, Moderate+, Severe+ or Extreme. Lower warnings do not
    send a notification.
  - **Quiet hours**: Off, 22:00–07:00, 23:00–08:00 or 00:00–07:00. During
    quiet hours the service still saves the forecast, but sends no warning
    notification.
  - **Test warning**: sends a test notification now, so you can check that
    notifications work.
  - **Help**: opens a short guide to the source line, the status messages, the
    location codes and the last network error.
* The text page puts each day on a new line and shows the day name in bold. A
  long text goes on more than one page with a **Next** button, so no word is
  cut.
* When a new NWS warning appears that the last forecast did not have, the watch
  vibrates. The app must be open for this vibration.
* Tap the warning line on the main page to open the warnings page. It shows all
  active NWS warnings with severity, start and end time, area, full text and
  instructions. The main warning line shows a count when more than one warning
  is active.
* The home-screen widget shows the place, current temperature, condition, high
  and low, today's rain chance and amount, the next few hours, the next rain
  chance, and the source time. Swipe left from the watchface to open it. Round
  and square watches use their own widget layout. A tap opens the page chosen
  in **Widget tap**.
* The shortcut card for Zepp OS 3.0+ shows the same forecast and fills the card
  height. Swipe left from the watchface to add it. A tap opens the page chosen
  in **Widget tap**.
* Expected rain amounts come from Open-Meteo for both providers. The watch
  shows millimetres with °C and inches with °F.
* The source line shows which provider gave the forecast: `NWS`,
  `NWS+Open-Meteo`, or `Open-Meteo`. It also shows the local time the forecast
  was saved, the age of an older forecast, or a short status message.
* A saved forecast that is under the Refresh window (30 minutes by default)
  is used again. An older forecast shows its age next to the source, for
  example `NWS · 2 h (text)` or `NWS+Open-Meteo · 2 h (text)`. After 6 hours
  the line adds `(old data)`. When the phone is offline, the last good
  forecast stays on the screen with `Offline · 2 h`. Long press the **7 days**
  button, or tap the source line, to get a new forecast at any time.
* An old forecast refreshes by itself while the main page stays open, and on
  resume. After a failed automatic try, the app waits 5 minutes before the next
  try.
* The main page uses these short status messages:
  - `Locating...`: the watch is looking for GPS, or the phone gets an
    approximate position. The dots move while the search is active.
  - `Waiting for GPS`: allow location access for the app, or check the phone
    connection.
  - `Location off`: the location permission is not allowed for the app. Tap the
    place name, open **Help**, and check the location line to see the GPS status
    and permission code. `Location: GPS A, permission 2` means GPS is looking
    and permission is allowed. `V` means GPS is invalid, `0` means location is
    not allowed, and `?` means the permission dialog gave no answer.
  - `No data`: no forecast yet. Open the main page once.
  - `Offline`: no connection to the phone. Check Bluetooth and the Zepp app.
  - `Error`: the weather service did not answer. Tap the source line to try
    again.
  - `NWS down`: NWS failed (not an outside-US point), so Open-Meteo data
    is shown.
  - `updating`: a new forecast is loading.
  The messages use the **Language** setting. For example, `NWS down` is
  `NWS aus` in German, `Sin NWS` in Spanish, and `NWS absent` in French.

## How the data moves

The watch has no internet. The data path is:

```
watch page  --(Bluetooth, ZML)-->  app-side (phone, inside Zepp app)  --(HTTPS)-->  NWS / Open-Meteo
watch page  <--(Bluetooth, ZML)--  app-side
```

* `page/index.js` checks the location permission, reads the GPS position, and
  sends it to the phone side. When GPS fails, it asks the phone side for an
  approximate position (`LOCATION_APPROX`). `page/search.js` sends a city name
  to the phone side (`GEOCODE_SEARCH`).
* `app-side/index.js` makes the HTTP requests and sends back one data object.
* `app-side/forecast.js` holds the URLs and the two normalisers. Both providers
  give the same shape, so the watch shows the same layout for each.
* `utils/cache.js` keeps the last forecast with the time it was saved, the last
  GPS fix, and the last approximate position. The screen has data at once at
  the next start.

## Weather providers

| Provider | Use | Key | Limits |
| --- | --- | --- | --- |
| NWS `api.weather.gov` | First choice, US only | No key, but a `User-Agent` header is required | Fair use. Use the cache and do not poll quickly. |
| Open-Meteo | Fallback, world wide | No key | 10,000 calls per day for non-commercial use. Data is CC BY 4.0: keep the "Open-Meteo" label on the screen. |
| Open-Meteo air quality `air-quality-api.open-meteo.com` | Air quality (US AQI), both paths | No key | Same Open-Meteo limits. |
| ipwho.is, then `get.geojs.io` | Approximate position when GPS fails | No key | Free tiers; used only on a GPS failure. |
| Open-Meteo geocoding `geocoding-api.open-meteo.com` | City search | No key | Same Open-Meteo limits; up to 5 results per search. |

NWS sends no sunrise, sunset, UV or rain nowcast values. When NWS answers, the
phone side makes one more small Open-Meteo request for those values, so the sun
line and the rain line are never empty. The source label then shows
`NWS+Open-Meteo`, without spaces. Outside the US, or when NWS fails, the
source line shows `Open-Meteo`. If NWS fails for another reason and Open-Meteo
answers, the source line also shows ` - NWS down`.

One more small request to the Open-Meteo air quality API gives the US air
quality index. If that request fails, the main page shows no AQI value and the
forecast is still shown.

The extra Open-Meteo request also gives the expected rain amount for each day
and hour, in millimetres. NWS does not send rain amounts. The watch converts
the amount to inches when the display unit is °F.

The request count is low:

* The app uses the saved forecast while it is under 30 minutes old, so a quick
  reopen sends no request.
* After 30 minutes the app asks again.
* The app also asks again when the GPS fix moves by more than about 2 km.
* The last approximate position from the phone is saved for 6 hours. The app
  uses it again without a phone request when GPS fails. After 6 hours, and on
  a source line tap, it asks the phone for a new approximate position.
* Long press the **7 days** button, or tap the source line, to force a new
  forecast. If the position is approximate, a tap on the source line also gets
  a new approximate position.
* When **Warnings** is on, the background service asks the phone for a new
  forecast on the Refresh interval (30, 60 or 120 minutes) while the app is
  closed. A failed try waits 5 minutes. The service saves the forecast for the
  app and the widget.
* Every HTTPS request has an 8-second timeout and one retry. Client errors
  (4xx, except 429) are not repeated. The last error text and time are saved
  and shown on the **Help** page.

If GPS is unavailable or invalid, the phone asks an IP geolocation service for
an approximate position: `ipwho.is` first, then `get.geojs.io`. Both are free
and need no key. The service sees the phone internet address, the same address
it uses for every HTTPS request. The position is city-level and not exact. The
app does not use this fallback while the GPS sensor is actively positioning.

## Before you install

1. **Check your appId.** `app.json` has `app.appId` set to `1140269`. Change it
   if your Zepp developer console shows a different ID.
2. **Check the contact in the NWS User-Agent.** `app-side/forecast.js` sends
   `ZeppWeather7d/1.7.0 (kd8ybj@gmail.com)` in the `USER_AGENT`
   constant. NWS uses it to contact you if your traffic causes a problem.
   Requests without this header get HTTP 403. Change the address if the contact
   changes.
3. **Install the packages:** `npm install`. The install also runs
   `tools/patch-zml.mjs`, which renames one field of `@zeppos/zml` that the
   watch JavaScript engine rejects. Without it the simulator preview stops with
   `SyntaxError: invalid property name`.

## Icons

`tools/make-icon.mjs` draws the icon: a blue sky circle with a sun, a cloud and
a lightning bolt. It writes three files:

| File | Size | Use |
| --- | --- | --- |
| `assets/common.r/icon.png` | 480x480 | Round watches. `app.json` uses this as the app icon. |
| `assets/common.s/icon.png` | 390x390 | Square watches. |
| `store/icon-240.png` | 240x240 | App store listing. The area outside the circle is transparent. |

Run `node tools/make-icon.mjs` after you change the sizes or the colours.

`npm run widget-preview` redraws `assets/common.r/preview_en-US.png` (480x480)
and `assets/common.s/preview_en-US.png` (390x450), the preview images of the
home-screen widget. It uses Chrome, or the program at the path in the
`CHROME_BIN` variable.

`npm run screens` redraws the eight store screens in `store/screens/` (360x360, transparent outside the screen); run it again after a layout change. The script uses Chrome, or the program at the path in the `CHROME_BIN` variable, and stops with an error if it finds no Chrome.

## Run and install

```bash
npx zeus dev       # simulator preview
npx zeus preview   # QR code for the Zepp app on your phone
npx zeus build     # install package in dist/
```

For `preview` you must log in first with `zeus login`. On the phone, turn on
Developer Mode (Profile > Settings > About > tap the Zepp icon 7 times), then
scan the QR code.

## The first start

The app checks the location permission on start and asks for it when needed.
Accept it. If the permission dialog gives no answer after 30 seconds, the app
uses the approximate position and the **Help** page shows `?` for the
permission code. A later permission grant still starts GPS.
Allow location access for the app in the Zepp app too, if the watch
shows `Location off` or `Waiting for GPS`. The **Help** page shows the last GPS
status and permission code (`A` = looking, `V` = invalid; `2` = allowed,
`0` = not allowed, `?` = no answer). If GPS is unavailable or invalid, the app shows the forecast
for the approximate position from the phone internet connection. The place name
then starts with `~`.

## Checks

```bash
npm run check:forecast
```

This runs `app-side/forecast.js` in Node against the live APIs for one point in
the US (NWS) and one point outside it (Open-Meteo), and prints the seven days,
the hours, the rain nowcast and the air quality. It needs the network.

```bash
npm test
```

This runs `tools/test.mjs` in Node. It needs no network and no watch. It covers
the forecast parsing (both providers, day and night detail, rain amounts, 24
hours, full alert details and the request order), city search, the IP
approximate position, the unit change, separate wind units and rain amount
text, the eight languages, the condition translations, the rain line text, the
age line, stale data, day length, moon phase, the automatic refresh helper, the
background service timing, warning severity filter and quiet hours, the next
rain chance, the new-alert check, the saved places, the widget layout and text,
the high contrast theme, the text cut for one line, the text page split and
section paging, and the watch location flow (30-second wait, active GPS
status, invalid fallback, source line tap refresh and timer stop).

## Privacy

Weather 7d has no account, no ads and no analytics. The watch position goes to
NWS and Open-Meteo for the forecast, a typed city name goes to Open-Meteo
geocoding, and the phone internet address goes to ipwho.is or get.geojs.io only
when GPS fails. The short privacy note for the app store is
[`store/PRIVACY.md`](store/PRIVACY.md).

## Release

```bash
npm run release -- patch          # version 1.5.1 -> 1.5.2, code + 1
npm run release -- minor          # version 1.5.1 -> 1.6.0
npm run release -- major          # version 1.5.1 -> 2.0.0
npm run release -- 1.6.0          # exact version
npm run release -- patch --dry-run
```

The release script updates `package.json`, `package-lock.json`, `app.json`,
the NWS User-Agent in `app-side/forecast.js`, the `README.md` User-Agent line
and `CHANGELOG.md`. It runs the tests and build, commits, tags, pushes `main`
and the tag with the GitHub credentials in the local git credential store,
then publishes the GitHub release with the built `.zab` file. If `npm test` or
`npm run build` fails, the script restores the version files to their state
before the release. The release notes come from the CHANGELOG `## Unreleased`
section, or from a file with `--notes <file>`.

`.github/workflows/ci.yml` runs `npm test` and `npm run build` on each push
and pull request, keeps the `.zab` package as an artifact, and attaches it to
a GitHub release when a `v*` tag is pushed.

## Units

The **Units** setting in **Places and settings** chooses the units. Auto keeps
the units of the provider that answered: °F and mph from NWS, °C and km/h from
Open-Meteo. The other choices fix °F with mph, or °C with km/h. The watch
converts the numbers when it shows them, so the saved forecast stays in the
provider units.

## Files

```
app.js                 mini program entry
app.json               manifest: pages, app-side, permissions, screen targets
app-side/index.js      phone side: HTTP requests, answers the watch
app-side/forecast.js   URLs, normalisers, WMO text table (no imports)
page/index.js          current conditions page, tap targets, new-alert vibration
page/days.js           seven day list page
page/text.js           detailed NWS text forecast, with day labels and pages
page/hours.js          next 12 hours page
page/menu.js           places and settings page
page/alerts.js         all active NWS warnings, full text and instructions
page/more.js           all weather data page for Large text mode
page/chart.js          7-day temperature chart, day length and moon phase
page/help.js           source line, status message and location state help page
page/search.js         city search letter grid and results
app-service/alerts.js  background warning service and notification
app-widget/index.js    shortcut card for Zepp OS 3.0+ with the saved forecast
secondary-widget/index.js  home-screen widget with the saved forecast
utils/cache.js         storage of the forecast, time stamp, GPS fix, approximate position and places
utils/location.js      GPS wait, active GPS status, fallback and tap refresh (no imports, tested)
utils/background.js    start, stop and permission for the warning service
utils/conditions.js    condition and severity names in eight languages (no imports, tested)
utils/settings.js      language, units, wind, text size, contrast, place, warnings, refresh and widget settings
utils/i18n.js          screen text in eight languages
utils/theme.js         normal and high contrast colours (no imports, tested)
utils/widget.js        widget layout, next hours text and tap page (no imports, tested)
utils/widget-view.js   shared widget and shortcut card view
utils/units.js         unit change (°F/°C, wind units) and rain amount text
utils/format.js        rain line, age line, stale note, day length, moon phase, warning filter, quiet hours, service timing, auto refresh and next rain
utils/layout.js        text split into pages and sections (no imports, used by the test)
utils/text.js          one-line text cut
tools/check-forecast.mjs  live API check
tools/test.mjs         offline tests (npm test)
tools/release.mjs      bump version, test, build, commit, tag, push, GitHub release
store/icon-240.png     240x240 icon for the app store
tools/make-icon.mjs    draws the icons
tools/make-preview.mjs draws the widget preview images
```
