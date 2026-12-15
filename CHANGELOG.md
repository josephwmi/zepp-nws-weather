# Change log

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
