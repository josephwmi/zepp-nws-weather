# Change log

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
