# Weather 7d — privacy note

Weather 7d has no account, no ads and no analytics. It does not collect or
store personal data on a server.

The app uses these network services to show the weather:

| Data | Sent to | Why |
| --- | --- | --- |
| GPS position (latitude and longitude) | US National Weather Service (`api.weather.gov`) | Forecast inside the United States |
| GPS position (latitude and longitude) | Open-Meteo (`api.open-meteo.com`, `air-quality-api.open-meteo.com`) | Forecast outside the US, sunrise, sunset, UV, rain amount and air quality |
| City name typed in **Find a city** | Open-Meteo geocoding (`geocoding-api.open-meteo.com`) | Find the coordinates of a city |
| Phone internet address (seen by the service) | `ipwho.is`, then `get.geojs.io` | Approximate position only when GPS fails |

The watch sends the position to the phone through the Zepp app, and the phone
makes the requests. Saved places, settings and the last forecast stay on the
watch. Warning notifications are made on the watch.

The data services use the position only to answer the request. See their own
privacy notes for details:

- NWS: https://www.weather.gov/privacy
- Open-Meteo: https://open-meteo.com/en/terms
- ipwho.is: https://ipwho.is
- geojs.io: https://www.geojs.io
