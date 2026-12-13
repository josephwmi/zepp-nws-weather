# Change log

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
