#!/usr/bin/env node
const fs = require('fs')
const path = require('path')

function walk(dir) {
  const files = []
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    const stat = fs.statSync(full)
    if (stat.isDirectory()) {
      files.push(...walk(full))
    } else {
      files.push(full)
    }
  }
  return files
}

function read(file) {
  return fs.readFileSync(file, 'utf8')
}

const projectRoot = process.cwd()
const srcDir = path.join(projectRoot, 'src')
const packageJson = path.join(projectRoot, 'package.json')

let failures = []

if (!fs.existsSync(srcDir)) {
  failures.push('src directory missing')
} else {
  const allFiles = walk(srcDir).filter(f => f.endsWith('.ts') || f.endsWith('.tsx') || f.endsWith('.js') || f.endsWith('.jsx'))

  // Check for specific component exports and patterns
  const chatWindowFile = allFiles.find(f => f.endsWith('ChatWindow.tsx') || f.endsWith('ChatWindow.jsx'))
  if (!chatWindowFile) {
    failures.push('ChatWindow component not found under src/components/chat')
  } else {
    const content = read(chatWindowFile)
    if (!/function TableWithCopy|const TableWithCopy/.test(content)) failures.push('TableWithCopy helper not found in ChatWindow')
    if (!/handleCopy\s*=|function handleCopy\(|navigator\.clipboard\.writeText/.test(content)) failures.push('handleCopy (clipboard) not found in ChatWindow')
    if (!/export function ChatWindow\(|export default ChatWindow/.test(content)) failures.push('ChatWindow export not present')
  }

  // Basic safety checks across source
  const largeFiles = allFiles.filter(f => fs.statSync(f).size > 200*1024)
  if (largeFiles.length) {
    console.warn('Warning: large files (>200KB) found:')
    largeFiles.forEach(f=>console.warn(' -', path.relative(projectRoot,f)))
  }

  // Find usages of console.log (warn but don't fail)
  const consoleLogs = []
  for (const f of allFiles) {
    const c = read(f)
    if (/console\.log\(/.test(c)) consoleLogs.push(path.relative(projectRoot, f))
  }
  if (consoleLogs.length) {
    console.warn('Found console.log() in files:')
    consoleLogs.forEach(f=>console.warn(' -', f))
  }
}

// Check package.json for scripts we expect
if (!fs.existsSync(packageJson)) {
  failures.push('package.json missing')
} else {
  const pj = JSON.parse(read(packageJson))
  const requiredScripts = ['dev','build','lint']
  for (const s of requiredScripts) if (!pj.scripts || !pj.scripts[s]) failures.push(`package.json missing script: ${s}`)
}

if (failures.length) {
  console.error('\nStatic checks failed:')
  failures.forEach(f=>console.error(' -', f))
  process.exit(2)
}

console.log('Static checks passed')
process.exit(0)
