// Draws the widget preview image for round and square watches.
//   node tools/make-preview.mjs
//
// The Zepp OS build needs a preview image for a secondary widget. The preview
// repeats the layout of secondary-widget/index.js with example values.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const JOBS = [
  { path: 'assets/common.r/preview_en-US.png', width: 480, height: 480, round: true },
  { path: 'assets/common.s/preview_en-US.png', width: 390, height: 450, round: false },
]

const PAGE = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
  #stage { position: relative; overflow: hidden; background: #0b1020;
           font-family: "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  .t { position: absolute; box-sizing: border-box; display: flex; align-items: center;
       justify-content: center; text-align: center; white-space: pre; overflow: hidden;
       line-height: 1.15; }
</style>
</head>
<body>
<div id="stage"></div>
<script>
const params = new URLSearchParams(location.search);
const width = Number(params.get('w'));
const height = Number(params.get('h'));
const stage = document.getElementById('stage');
stage.style.width = width + 'px';
stage.style.height = height + 'px';
stage.style.borderRadius = params.get('round') === '1' ? '50%' : Math.round(width * 0.12) + 'px';
const C = { white: '#ffffff', grey: '#9fb0c9', accent: '#6fc4f2' };
const box = { x: Math.round(width * 0.13), w: Math.round(width * 0.74) };
function text(y, h, size, color, value) {
  const d = document.createElement('div');
  d.className = 't';
  d.textContent = value;
  d.style.left = box.x + 'px';
  d.style.top = Math.round(height * y) + 'px';
  d.style.width = box.w + 'px';
  d.style.height = Math.round(height * h) + 'px';
  d.style.color = color;
  d.style.fontSize = Math.round(width * size) + 'px';
  stage.appendChild(d);
}
text(0.08, 0.075, 0.048, C.grey, 'Seattle, WA');
text(0.155, 0.19, 0.17, C.white, '48\\u00b0F');
text(0.35, 0.085, 0.058, C.white, 'Mostly Cloudy');
text(0.435, 0.065, 0.05, C.accent, 'H 52\\u00b0   L 44\\u00b0');
text(0.505, 0.07, 0.05, C.accent, 'Rain: 60% \\u00b7 2.4mm');
text(0.58, 0.065, 0.047, C.grey, 'Next rain 80% at 15:00');
text(0.67, 0.055, 0.04, C.grey, 'NWS+Open-Meteo \\u00b7 14:25');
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

const chrome = findChrome()
const temp = mkdtempSync(join(tmpdir(), 'weather-preview-'))
const page = join(temp, 'preview.html')
writeFileSync(page, PAGE)
const url = pathToFileURL(page).href

for (const job of JOBS) {
  const folder = job.path.slice(0, job.path.lastIndexOf('/'))
  mkdirSync(folder, { recursive: true })
  const output = resolve(job.path)
  const result = spawnSync(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--default-background-color=00000000',
      '--force-device-scale-factor=1',
      `--window-size=${job.width},${job.height}`,
      `--screenshot=${output}`,
      `${url}?w=${job.width}&h=${job.height}&round=${job.round ? '1' : '0'}`,
    ],
    { stdio: 'ignore' },
  )
  if (result.error) throw result.error
  if (!existsSync(output)) {
    console.error(`Chrome did not write ${job.path} (exit ${result.status})`)
    process.exit(1)
  }
  const size = readFileSync(output)
  console.log(`wrote ${job.path} (${size.readUInt32BE(16)}x${size.readUInt32BE(20)})`)
}

rmSync(temp, { recursive: true, force: true })
