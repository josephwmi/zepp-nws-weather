// Release Weather 7d: bump the version, run the checks and build, commit, tag,
// push and publish the GitHub release with the .zab file.
//
//   npm run release -- patch          # 1.5.1 -> 1.5.2
//   npm run release -- minor          # 1.5.1 -> 1.6.0
//   npm run release -- major          # 1.5.1 -> 2.0.0
//   npm run release -- 1.6.0          # exact version
//   npm run release -- patch --dry-run
//
// It needs git credentials for GitHub in the local git credential store, the
// same as a normal `git push`. The release notes come from the CHANGELOG
// `## Unreleased` section, or from the file given with --notes <file>.

import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const notesIndex = args.indexOf('--notes')
const notesFile = notesIndex >= 0 ? args[notesIndex + 1] : ''
const positional = args.filter((item, index) => {
  if (item.startsWith('--')) return false
  if (notesIndex >= 0 && index === notesIndex + 1) return false
  return true
})
const kind = positional[0] || 'patch'

function fail(message) {
  console.error(`release: ${message}`)
  process.exit(1)
}

function parseVersion(text) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(text || '').trim())
  if (!match) fail(`bad version "${text}" (use patch, minor, major or X.Y.Z)`)
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) }
}

function nextVersion(current, type) {
  if (/^v?\d+\.\d+\.\d+$/.test(type)) return parseVersion(type)
  const value = parseVersion(current)
  if (type === 'major') return { major: value.major + 1, minor: 0, patch: 0 }
  if (type === 'minor') return { major: value.major, minor: value.minor + 1, patch: 0 }
  if (type === 'patch') return { major: value.major, minor: value.minor, patch: value.patch + 1 }
  fail(`unknown bump type "${type}" (use patch, minor, major or X.Y.Z)`)
}

function replaceOnce(text, search, replacement, file) {
  if (text.indexOf(search) < 0) fail(`expected text not found in ${file}: ${search}`)
  return text.replace(search, replacement)
}

// Original text of every file the version bump changes. A failed test or build
// writes these back, so the working tree is not left half-bumped.
const sources = {
  'package.json': readFileSync('package.json', 'utf8'),
  'package-lock.json': readFileSync('package-lock.json', 'utf8'),
  'app.json': readFileSync('app.json', 'utf8'),
  'app-side/forecast.js': readFileSync('app-side/forecast.js', 'utf8'),
  'README.md': readFileSync('README.md', 'utf8'),
  'CHANGELOG.md': readFileSync('CHANGELOG.md', 'utf8'),
}

function restoreVersionFiles() {
  for (const file of Object.keys(sources)) writeFileSync(file, sources[file])
  console.log('Version files restored to their state before the release.')
}

const packageJson = JSON.parse(sources['package.json'])
const appJson = JSON.parse(sources['app.json'])
const oldVersion = packageJson.version
const oldCode = Number(appJson.app.version.code) || 0
const next = nextVersion(oldVersion, kind)
const newVersion = `${next.major}.${next.minor}.${next.patch}`
const newCode = oldCode + 1

console.log(`Weather 7d release: ${oldVersion} (code ${oldCode}) -> ${newVersion} (code ${newCode})`)

const changelogSource = sources['CHANGELOG.md']
const hasUnreleased = changelogSource.includes('## Unreleased')
const notesText = notesFile ? readFileSync(notesFile, 'utf8').trim() : ''

if (dryRun) {
  console.log('Dry run: no files are changed.')
  console.log(`  package.json, package-lock.json: version ${newVersion}`)
  console.log(`  app.json: version ${newVersion}, code ${newCode}`)
  console.log(`  app-side/forecast.js, README.md: User-Agent version ${newVersion}`)
  console.log(`  CHANGELOG.md: ${hasUnreleased ? 'rename Unreleased' : 'new section'} ${newVersion}`)
  console.log('  run npm test and npm run build')
  console.log(`  commit, tag v${newVersion}, push origin main and the tag`)
  console.log(`  GitHub release v${newVersion} with the built .zab file`)
  process.exit(0)
}

// ------------------------------------------------------------ version files

let pkg = sources['package.json']
pkg = replaceOnce(pkg, `"version": "${oldVersion}"`, `"version": "${newVersion}"`, 'package.json')
writeFileSync('package.json', pkg)

const lock = JSON.parse(sources['package-lock.json'])
if (lock.version) lock.version = newVersion
if (lock.packages && lock.packages['']) lock.packages[''].version = newVersion
writeFileSync('package-lock.json', `${JSON.stringify(lock, null, 2)}\n`)

let app = sources['app.json']
app = replaceOnce(app, `"code": ${oldCode}`, `"code": ${newCode}`, 'app.json')
app = replaceOnce(app, `"name": "${oldVersion}"`, `"name": "${newVersion}"`, 'app.json')
writeFileSync('app.json', app)

let forecast = sources['app-side/forecast.js']
forecast = replaceOnce(
  forecast,
  `ZeppWeather7d/${oldVersion} (kd8ybj@gmail.com)`,
  `ZeppWeather7d/${newVersion} (kd8ybj@gmail.com)`,
  'app-side/forecast.js',
)
writeFileSync('app-side/forecast.js', forecast)

let readme = sources['README.md']
readme = replaceOnce(
  readme,
  `ZeppWeather7d/${oldVersion} (kd8ybj@gmail.com)`,
  `ZeppWeather7d/${newVersion} (kd8ybj@gmail.com)`,
  'README.md',
)
writeFileSync('README.md', readme)

// Changelog: use the Unreleased section, or make a simple section.
let changelog = changelogSource
if (hasUnreleased) {
  changelog = changelog.replace('## Unreleased', `## ${newVersion}`)
} else {
  const entry = `## ${newVersion}\n\n**Changed**\n\n- The version number is ${newVersion}, code ${newCode}.\n\n`
  const first = changelog.indexOf('\n## ')
  changelog = first < 0 ? `${changelog.trimEnd()}\n\n${entry}` : `${changelog.slice(0, first + 1)}${entry}${changelog.slice(first + 1)}`
}
const sectionStart = changelog.indexOf(`## ${newVersion}`)
const afterHeading = changelog.indexOf('\n', sectionStart)
const nextSection = changelog.indexOf('\n## ', afterHeading)
const sectionEnd = nextSection < 0 ? changelog.length : nextSection + 1
let section = changelog.slice(afterHeading + 1, sectionEnd)
const versionLine = `- The version number is ${newVersion}, code ${newCode}.`
if (!section.includes(versionLine) && !section.includes('The version number is')) {
  const marker = section.indexOf('**Changed**')
  if (marker >= 0) {
    section = section.replace('**Changed**', `**Changed**\n\n${versionLine}\n`)
  } else {
    section = `${section.trimEnd()}\n\n**Changed**\n\n${versionLine}\n\n`
  }
}
changelog = `${changelog.slice(0, afterHeading + 1)}${section}${changelog.slice(sectionEnd)}`
writeFileSync('CHANGELOG.md', changelog)

const bodyText = notesText || section.replace(/^\s+|\s+$/g, '')

// ---------------------------------------------------------- checks and build

function run(command, argv, extra) {
  const result = spawnSync(command, argv, Object.assign({ stdio: 'inherit', shell: process.platform === 'win32' }, extra || {}))
  if (result.error || result.status !== 0) {
    restoreVersionFiles()
    if (result.error) fail(`${command} failed to start: ${result.error.message}`)
    fail(`${command} ${argv.join(' ')} failed with exit code ${result.status}`)
  }
}

run('npm', ['test'])
run('npm', ['run', 'build'])

const assets = readdirSync('dist')
  .filter((name) => name.endsWith('.zab'))
  .map((name) => join('dist', name))
  .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
if (!assets.length) {
  restoreVersionFiles()
  fail('no .zab file found in dist/')
}
const asset = assets[0]
console.log(`Build file: ${asset}`)

// ------------------------------------------------------- commit, tag, push

function git(argv, extra) {
  return spawnSync('git', argv, Object.assign({ encoding: 'utf8' }, extra || {}))
}

const firstBullet = section
  .split(/\r?\n/)
  .map((line) => line.trim())
  .find((line) => line.indexOf('- ') === 0 && line.indexOf('The version number is') < 0)
const summary = (firstBullet ? firstBullet.slice(2) : 'version bump').replace(/\s+/g, ' ').slice(0, 68)
const message = `Release ${newVersion}: ${summary}\n\n🤖 Generated with Freebuff\nCo-Authored-By: Freebuff <noreply@freebuff.com>`

let result = git(['add', '-A'])
if (result.status !== 0) fail(result.stderr || 'git add failed')
result = git(['diff', '--cached', '--quiet'])
if (result.status === 0) fail('nothing to commit')

const commitFile = join(process.env.TEMP || process.env.TMPDIR || '/tmp', `weather-release-${process.pid}.txt`)
writeFileSync(commitFile, message)
result = git(['commit', '-F', commitFile])
if (result.status !== 0) fail(result.stderr || 'git commit failed')
result = git(['tag', '-a', `v${newVersion}`, '-m', `Weather 7d ${newVersion}`])
if (result.status !== 0) fail(result.stderr || 'git tag failed')

const credential = git(['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n' })
if (credential.status !== 0) fail('git credential fill failed')
const fields = {}
for (const line of (credential.stdout || '').split(/\r?\n/)) {
  const at = line.indexOf('=')
  if (at > 0) fields[line.slice(0, at)] = line.slice(at + 1)
}
const user = fields.username || ''
const password = fields.password || ''
if (!user || !password) fail('no GitHub credentials in git credential store')
const basic = Buffer.from(`${user}:${password}`).toString('base64')

const remote = git(['remote', 'get-url', 'origin'])
const repoMatch = /github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?$/.exec((remote.stdout || '').trim())
if (!repoMatch) fail('origin is not a GitHub repository')
const repo = `${repoMatch[1]}/${repoMatch[2]}`

result = git(['-c', `http.extraheader=Authorization: Basic ${basic}`, 'push', 'origin', 'main', `v${newVersion}`])
if (result.status !== 0) fail(result.stderr || 'git push failed')
console.log(`Pushed main and v${newVersion} to ${repo}`)

// ---------------------------------------------------------- GitHub release

const api = `https://api.github.com/repos/${repo}/releases`
const headers = {
  Authorization: `Bearer ${password}`,
  Accept: 'application/vnd.github+json',
  'Content-Type': 'application/json',
  'User-Agent': 'weather-7d-release',
}
const created = await fetch(api, {
  method: 'POST',
  headers,
  body: JSON.stringify({
    tag_name: `v${newVersion}`,
    target_commitish: 'main',
    name: `Weather 7d ${newVersion}`,
    body: bodyText,
    draft: false,
    prerelease: false,
  }),
})
const release = await created.json().catch(() => null)
if (!created.ok || !release || !release.id) {
  fail(`GitHub release failed: HTTP ${created.status} ${release && release.message ? release.message : ''}`)
}
const assetName = asset.split(/[\\/]/).pop()
const upload = await fetch(`https://uploads.github.com/repos/${repo}/releases/${release.id}/assets?name=${encodeURIComponent(assetName)}`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${password}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/octet-stream',
    'User-Agent': 'weather-7d-release',
  },
  body: readFileSync(asset),
})
const uploaded = await upload.json().catch(() => null)
if (!upload.ok || !uploaded || !uploaded.id) {
  fail(`GitHub asset upload failed: HTTP ${upload.status} ${uploaded && uploaded.message ? uploaded.message : ''}`)
}
console.log(`Release published: ${release.html_url}`)
console.log(`Asset uploaded: ${assetName} (${uploaded.size} bytes)`)
