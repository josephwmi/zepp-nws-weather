// The ZML messaging code has a class field named `set`:
//   J = class { set = new Set; add(e) { this.set.add(e) } ... }
// The JavaScript engine of the watch reads `set =` in a class body as the start
// of a setter and stops with "SyntaxError: invalid property name". The store
// build compiles the code, so it is not affected, but the simulator preview runs
// the source and fails. This script renames the field to `items`.
//
// It runs after `npm install` (see package.json) and is safe to run again.
//   node tools/patch-zml.mjs

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = 'node_modules/@zeppos/zml/dist'
const OLD_FIELD = 'set=/* @__PURE__ */ new Set'
const NEW_FIELD = 'items=/* @__PURE__ */ new Set'
// The watch engine does not parse static class fields with initializers
// (`static Name = {...}`) or compile static getters. Move the constants out
// of the class as plain property assignments.
const STATIC_FIELDS = 'static PermissionStatus={unauthorized:0,error:1,authorized:2};static RequestPermissionResult={cancel:0,error:1,granted:2};'
const STATIC_GETTERS = 'static get PermissionStatus(){return {unauthorized:0,error:1,authorized:2}}static get RequestPermissionResult(){return {cancel:0,error:1,granted:2}}'
const STATIC_ASSIGNS = 's.PermissionStatus={unauthorized:0,error:1,authorized:2};s.RequestPermissionResult={cancel:0,error:1,granted:2};'
// The same engine does not parse logical assignment such as `error ??= value`.
const NULLISH_ASSIGN = /([A-Za-z_$][A-Za-z0-9_$]*)\?\?=([A-Za-z_$][A-Za-z0-9_$]*)/g

function filesIn(folder) {
  const found = []
  for (const name of readdirSync(folder)) {
    const path = join(folder, name)
    if (statSync(path).isDirectory()) found.push(...filesIn(path))
    else if (name.endsWith('.js')) found.push(path)
  }
  return found
}

let changed = 0

for (const path of filesIn(ROOT)) {
  const source = readFileSync(path, 'utf8')
  let patched = source
    .split(OLD_FIELD)
    .join(NEW_FIELD)
    .replace(/this\.set\b/g, 'this.items')
    .replace(NULLISH_ASSIGN, '$1==null&&($1=$2)')
  if (patched.includes(STATIC_FIELDS) || patched.includes(STATIC_GETTERS)) {
    patched = patched
      .replace(STATIC_FIELDS, '')
      .replace(STATIC_GETTERS, '')
      .replace(';const{showToast:c}', ';' + STATIC_ASSIGNS + 'const{showToast:c}')
  }
  if (patched === source) continue
  writeFileSync(path, patched)
  changed += 1
  console.log(`fix  ${path}`)
}

console.log(changed ? `patched ${changed} file(s)` : 'nothing to do')
