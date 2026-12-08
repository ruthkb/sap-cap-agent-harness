#!/usr/bin/env node
// PostToolUse hook for Claude Code: checks every file the agent writes or edits.
//
//   *.cds                           -> the model of the nearest CAP project must compile
//   webapp/**/*.{js,xml,json,html}  -> ui5lint must report no findings for that file
//
// On failure it prints the findings to stderr and exits with code 2, which Claude Code
// feeds back to the agent right away, so it fixes the problem before moving on.
// Exit code 0 means "nothing to report". Needs only Node.js; works on Windows/macOS/Linux.

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const MAX_LINES = 40
const ANSI_COLORS = /\x1b\[[0-9;]*m/g

const input = JSON.parse(readFileSync(0, 'utf8') || '{}')
const file = input.tool_input?.file_path
if (!file) process.exit(0)

const absolute = path.resolve(input.cwd ?? process.cwd(), file)
if (!existsSync(absolute)) process.exit(0)

if (absolute.endsWith('.cds')) checkCdsModel(absolute)
else if (/[\\/]webapp[\\/].+\.(js|xml|json|html)$/.test(absolute)) checkUi5File(absolute)
process.exit(0)

/** Walks up from the folder of `start` and returns the first folder for which `test` is true. */
function findUp(start, test) {
  for (let dir = path.dirname(start); ; dir = path.dirname(dir)) {
    if (test(dir)) return dir
    if (dir === path.dirname(dir)) return null
  }
}

function isCapProject(dir) {
  const pkg = path.join(dir, 'package.json')
  if (!existsSync(pkg)) return false
  const { dependencies = {}, devDependencies = {} } = JSON.parse(readFileSync(pkg, 'utf8'))
  return '@sap/cds' in dependencies || '@sap/cds' in devDependencies
}

function checkCdsModel(cdsFile) {
  const root = findUp(cdsFile, isCapProject)
  if (!root || !existsSync(path.join(root, 'node_modules', '@sap', 'cds'))) return
  const run = spawnSync(process.execPath, ['-e', "require('@sap/cds').load('*')"], {
    cwd: root,
    encoding: 'utf8'
  })
  if (run.status !== 0) {
    const output = lines(run.stderr || run.stdout)
    const messages = output.filter(line => /:\d+(-\d+)?: (Error|Warning):/.test(line))
    fail(`CDS model in ${root} does not compile after editing ${path.basename(cdsFile)}:`,
      messages.length ? messages : output)
  }
}

function checkUi5File(webappFile) {
  const appRoot = findUp(webappFile, dir => existsSync(path.join(dir, 'ui5.yaml')))
  if (!appRoot) return
  let linterBin
  try {
    const require = createRequire(path.join(appRoot, 'noop.js'))
    const pkgPath = require.resolve('@ui5/linter/package.json')
    const { bin } = JSON.parse(readFileSync(pkgPath, 'utf8'))
    linterBin = path.join(path.dirname(pkgPath), typeof bin === 'string' ? bin : bin.ui5lint)
  } catch {
    return // @ui5/linter is not installed: nothing to check against
  }
  const relative = path.relative(appRoot, webappFile).split(path.sep).join('/')
  const run = spawnSync(process.execPath, [linterBin, relative], { cwd: appRoot, encoding: 'utf8' })
  if (run.status !== 0) {
    const output = lines(run.stdout || run.stderr)
    const findings = output.filter(line => /^\s+\d+:\d+/.test(line))
    fail(`ui5lint found problems in ${relative}:`, findings.length ? findings : output)
  }
}

/** Splits tool output into non-empty lines without terminal colors. */
function lines(text = '') {
  return text.replace(ANSI_COLORS, '').split(/\r?\n/).filter(line => line.trim())
}

function fail(title, details) {
  const shown = details.slice(0, MAX_LINES)
  const more = details.length > MAX_LINES ? [`... and ${details.length - MAX_LINES} more`] : []
  process.stderr.write([title, ...shown, ...more, 'Fix this before continuing.'].join('\n') + '\n')
  process.exit(2)
}
