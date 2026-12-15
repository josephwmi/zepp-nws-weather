// Draws the four store screens for round watches and for square watches.
//   npm run screens
//
// The pages repeat the positions, sizes and colours of page/index.js and
// page/days.js. Chrome draws them, because the text needs a font engine.
// The page is drawn 480 units wide, as on the watch, and then scaled to 360 px.
// The area outside the round screen (or outside the rounded square screen) is
// transparent. Change a layout in invalidate pages, then run this script again.

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const OUTPUT = 360 // final image size, in pixels
const DESIGN = 480 // design width of the page, in the same units as page/index.js
const OUT_DIR = 'store/screens'
const SHAPES = [
  { name: 'round', radius: '50%' },
  { name: 'square', radius: '56px' },
]
const SCREENS = ['main', 'alert', 'week', 'empty']

const PAGE = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
  #stage { position: relative; width: 480px; height: 480px; overflow: hidden;
           background: #0b1020; transform-origin: 0 0;
           font-family: "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  .t { position: absolute; box-sizing: border-box; display: flex; align-items: center;
       justify-content: center; text-align: center; white-space: pre; overflow: hidden;
       line-height: 1.15; }
  .wrap { white-space: normal; }
  .btn { position: absolute; box-sizing: border-box; display: flex; align-items: center;
         justify-content: center; border-radius: 26px; background: #1f2b45; color: #ffffff;
         font-size: 23px; }
  .list { position: absolute; left: 50px; top: 80px; width: 380px; height: 320px; overflow: hidden; }
  .row { position: absolute; left: 0; width: 380px; height: 94px; border-radius: 24px;
         background: #18213a; }
  .row .t { justify-content: flex-start; text-align: left; }
</style>
</head>
<body>
<div id="stage"></div>
<script>
const C = { white: '#ffffff', grey: '#9fb0c9', accent: '#6fc4f2', warn: '#ffb74d' };
const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
stage.style.transform = 'scale(' + (${OUTPUT} / ${DESIGN}) + ')';
stage.style.borderRadius = params.get('shape') === 'round' ? '50%' : '${SHAPES[1].radius}';

function text(box) {
  var d = document.createElement('div');
  d.className = 't' + (box.wrap ? ' wrap' : '');
  d.textContent = box.text || '';
  d.style.position = 'absolute';
  d.style.left = box.x + 'px';
  d.style.top = box.y + 'px';
  d.style.width = box.w + 'px';
  d.style.height = box.h + 'px';
  d.style.color = box.color;
  d.style.fontSize = box.size + 'px';
  (box.parent || stage).appendChild(d);
}

// Same boxes as page/index.js: 340 px wide at x 70, as on the 480 px screen.
function mainPage(data) {
  text({ x: 70, y: 42, w: 340, h: 26, size: 23, color: C.grey, text: data.loc });
  text({ x: 70, y: 70, w: 340, h: 88, size: 68, color: C.white, text: data.temp });
  text({ x: 70, y: 160, w: 340, h: 30, size: 25, color: C.white, text: data.cond });
  text({ x: 70, y: 192, w: 340, h: 26, size: 23, color: C.accent, text: data.hilo });
  text({ x: 70, y: 220, w: 340, h: 24, size: 21, color: C.grey, text: data.wind });
  text({ x: 70, y: 246, w: 340, h: 24, size: 21, color: C.grey, text: data.extra });
  text({ x: 70, y: 272, w: 340, h: 24, size: 21, color: C.accent, text: data.sun });
  text({ x: 70, y: 298, w: 340, h: 50, size: 20, color: C.warn, text: data.alert, wrap: true });
  // The rain line for the next hour takes the alert place when there is no alert.
  text({ x: 70, y: 311, w: 340, h: 26, size: 21, color: C.accent, text: data.rain });
  text({ x: 70, y: 350, w: 340, h: 22, size: 18, color: C.grey, text: data.source });
  var b = document.createElement('div');
  b.className = 'btn';
  b.style.left = '120px';
  b.style.top = '378px';
  b.style.width = '240px';
  b.style.height = '52px';
  b.textContent = '7 days';
  stage.appendChild(b);
}

// Same rows and text boxes as the scroll list in page/days.js.
function weekPage(rows) {
  var list = document.createElement('div');
  list.className = 'list';
  stage.appendChild(list);
  rows.forEach(function (row, i) {
    var r = document.createElement('div');
    r.className = 'row';
    r.style.top = (i * 104) + 'px';
    list.appendChild(r);
    text({ x: 20, y: 6, w: 88, h: 30, size: 25, color: C.white, text: row.day, parent: r });
    text({ x: 112, y: 8, w: 126, h: 28, size: 23, color: C.accent, text: row.highLow, parent: r });
    text({ x: 240, y: 12, w: 120, h: 22, size: 19, color: C.grey, text: row.rain, parent: r });
    text({ x: 20, y: 38, w: 202, h: 22, size: 18, color: C.grey, text: row.text, parent: r });
    text({ x: 226, y: 38, w: 136, h: 22, size: 18, color: C.grey, text: row.wind, parent: r });
    text({ x: 20, y: 62, w: 342, h: 26, size: 21, color: C.accent, text: row.sun, parent: r });
  });
}

// Values are examples, not live data.
var NOW = {
  loc: 'Seattle, WA',
  temp: '48\u00b0F',
  cond: 'Mostly Cloudy',
  hilo: 'H 52\u00b0   L 44\u00b0   60% rain',
  wind: 'SW 12 mph   max 18 mph',
  extra: 'Feels 45\u00b0   82% hum   Dew 41\u00b0',
  sun: 'Rise 07:42 Set 16:21 UV 1 AQI 42',
  alert: '',
  rain: 'No rain in the next hour',
  // The source line ends with the text mark that page/index.js adds.
  source: 'NWS+Open-Meteo 14:25 (text)'
};

var ALERT = {
  loc: 'Denver, CO',
  temp: '29\u00b0F',
  cond: 'Scattered Snow Showers',
  hilo: 'H 33\u00b0   L 17\u00b0   40% rain',
  wind: 'N 18 mph   max 26 mph',
  extra: 'Feels 18\u00b0   71% hum   Dew 9\u00b0',
  sun: 'Rise 07:11 Set 16:38 UV 2 AQI 61',
  alert: '! Winter Weather Advisory',
  rain: '',
  // NWS is down here, so only Open-Meteo data exists and there is no text.
  source: 'Open-Meteo - NWS down (no text)'
};

// What render() shows before the first forecast: '--' and the message only.
var EMPTY = {
  loc: '', temp: '--', cond: 'Waiting for GPS', hilo: '', wind: '', extra: '',
  sun: '', alert: '', rain: '', source: ''
};

var ROWS = [
  { day: 'Mon', highLow: '52\u00b0 / 44\u00b0', rain: '60% rain', text: 'Mostly Cloudy', wind: 'SW 12 mph', sun: 'Rise 07:42  Set 16:21  UV 1' },
  { day: 'Tue', highLow: '49\u00b0 / 41\u00b0', rain: '80% rain', text: 'Rain Showers', wind: 'W 15 mph', sun: 'Rise 07:43  Set 16:20  UV 0' },
  { day: 'Wed', highLow: '45\u00b0 / 36\u00b0', rain: '35% rain', text: 'Partly Cloudy', wind: 'NW 9 mph', sun: 'Rise 07:44  Set 16:19  UV 2' },
  { day: 'Thu', highLow: '38\u00b0 / 30\u00b0', rain: '55% rain', text: 'Snow Showers Likely', wind: 'N 11 mph', sun: 'Rise 07:45  Set 16:19  UV 1' },
  { day: 'Fri', highLow: '35\u00b0 / 27\u00b0', rain: '20% rain', text: 'Cloudy', wind: 'NE 7 mph', sun: 'Rise 07:46  Set 16:18  UV 1' }
];

var kind = params.get('s') || 'main';
if (kind === 'main') mainPage(NOW);
if (kind === 'alert') mainPage(ALERT);
if (kind === 'empty') mainPage(EMPTY);
if (kind === 'week') weekPage(ROWS);
</script>
</body>
</html>
`

function findChrome() {
  const paths = [
    process.env.CHROME_BIN,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean)
  for (const path of paths) {
    if (existsSync(path)) return path
  }
  console.error('Chrome not found. Set CHROME_BIN to the Chrome or Chromium program.')
  process.exit(1)
}

// Width and height sit at byte 16 of a PNG file, after the 8 byte signature
// and the IHDR length and type. The image is RGBA from Chrome.
function pngSize(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20), alpha: buffer[25] === 6 }
}

const chrome = findChrome()
const temp = mkdtempSync(join(tmpdir(), 'weather-screens-'))
const page = join(temp, 'screen.html')
writeFileSync(page, PAGE)
const url = pathToFileURL(page).href
mkdirSync(OUT_DIR, { recursive: true })
const outDir = resolve(OUT_DIR)

for (const shape of SHAPES) {
  for (let i = 0; i < SCREENS.length; i += 1) {
    const name = `${shape.name}-${i + 1}-${SCREENS[i]}.png`
    const file = join(outDir, name)
    const result = spawnSync(
      chrome,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--default-background-color=00000000',
        '--force-device-scale-factor=1',
        `--window-size=${OUTPUT},${OUTPUT}`,
        `--screenshot=${file}`,
        `${url}?s=${SCREENS[i]}&shape=${shape.name}`,
      ],
      { stdio: 'ignore' },
    )
    if (result.error) throw result.error
    if (!existsSync(file)) {
      console.error(`Chrome did not write ${name} (exit ${result.status})`)
      process.exit(1)
    }
    const size = pngSize(readFileSync(file))
    if (size.width !== OUTPUT || size.height !== OUTPUT || !size.alpha) {
      console.error(`${name} is ${size.width}x${size.height}, alpha ${size.alpha}`)
      process.exit(1)
    }
    console.log(`wrote ${OUT_DIR}/${name} (${size.width}x${size.height})`)
  }
}

rmSync(temp, { recursive: true, force: true })
