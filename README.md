# Weather 7d — Zepp OS mini program

A seven day forecast for Amazfit watches (Zepp OS 3.0 and later).

* It reads your GPS position on the watch.
* It asks the US National Weather Service (NWS) for the forecast. NWS is the
  official source inside the United States.
* If the position is outside the US, or NWS fails, it uses Open-Meteo. Open-Meteo
  covers the whole world.
* The main page shows the current conditions and today's high, low and rain
  chance, the wind, the feel temperature, the humidity, the sunrise, the sunset
  and the UV index. The **7 days** button opens the full week list. Each week row
  shows the day, high and low, rain chance, weather, wind, sunrise, sunset and
  UV index.
* Tap the condition name on the main page to read today's detailed NWS text
  forecast, for example "Mostly cloudy, with a high near 52. Southwest wind
  around 12 mph." The source line ends with `(text)` or `(no text)`, so you know
  before you tap. The same text opens from a tap on a week row.
* This text comes from NWS only. A day without text opens a page that says
  "NWS text not available", so the tap is never ignored.
* A saved forecast that is under 30 minutes old is used again. Long press the
  **7 days** button to get a new forecast at any time.

## How the data moves

The watch has no internet. The data path is:

```
watch page  --(Bluetooth, ZML)-->  app-side (phone, inside Zepp app)  --(HTTPS)-->  NWS / Open-Meteo
watch page  <--(Bluetooth, ZML)--  app-side
```

* `page/index.js` reads the GPS position and sends it to the phone side.
* `app-side/index.js` makes the HTTP requests and sends back one data object.
* `app-side/forecast.js` holds the URLs and the two normalisers. Both providers
  give the same shape, so the watch shows the same layout for each.
* `utils/cache.js` keeps the last forecast with the time it was saved, and the
  last GPS fix. The screen has data at once at the next start.

## Weather providers

| Provider | Use | Key | Limits |
| --- | --- | --- | --- |
| NWS `api.weather.gov` | First choice, US only | No key, but a `User-Agent` header is required | Fair use. Use the cache and do not poll quickly. |
| Open-Meteo | Fallback, world wide | No key | 10,000 calls per day for non-commercial use. Data is CC BY 4.0: keep the "Open-Meteo" label on the screen. |

NWS sends no sunrise, sunset or UV values. When NWS answers, the phone side
makes one more small Open-Meteo request for those three values, so the sun line
is never empty. The source label then shows `NWS + Open-Meteo`.

The request count is low:

* The app uses the saved forecast while it is under 30 minutes old, so a quick
  reopen sends no request.
* After 30 minutes the app asks again.
* The app also asks again when the GPS fix moves by more than about 2 km.
* Long press the **7 days** button to force a new forecast.

## Before you install

1. **Check your appId.** `app.json` has `app.appId` set to `1140269`. Change it
   if your Zepp developer console shows a different ID.
2. **Check the contact in the NWS User-Agent.** `app-side/forecast.js` sends
   `ZeppWeather7d/1.2.1 (joewisdom@cherryhealth.com)` in the `USER_AGENT`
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

The watch asks for the location permission when you install the app. Accept it.
Allow location access for the app in the Zepp app too, if the watch shows
`Waiting for GPS`.

## Checks

```bash
npm run check:forecast
```

This runs `app-side/forecast.js` in Node against the live APIs for one point in
the US (NWS) and one point outside it (Open-Meteo), and prints the seven days.

## Units

The screen shows the units of the provider that answered: °F and mph from NWS,
°C and km/h from Open-Meteo. There is no unit switch, because the provider
follows the country.

## Files

```
app.js                 mini program entry
app.json               manifest: pages, app-side, permissions, screen targets
app-side/index.js      phone side: HTTP requests, answers the watch
app-side/forecast.js   URLs, normalisers, WMO text table (no imports)
page/index.js          current conditions page
page/days.js           seven day list page
page/text.js           detailed NWS text forecast of one day
utils/cache.js         storage of the forecast, its time stamp and the GPS fix
tools/check-forecast.mjs  live API check
store/icon-240.png     240x240 icon for the app store
tools/make-icon.mjs    draws the icons
```
