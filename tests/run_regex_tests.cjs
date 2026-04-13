#!/usr/bin/env node
const fs = require('fs')
const path = require('path')

const projectRoot = process.cwd()
const chatPath = path.join(projectRoot, 'src', 'components', 'chat', 'ChatWindow.tsx')

function fail(msg) {
  console.error('FAIL:', msg)
  process.exit(2)
}

if (!fs.existsSync(chatPath)) {
  fail('ChatWindow.tsx not found')
}

const content = fs.readFileSync(chatPath, 'utf8')

// Ensure table copy button label exists
if (!/Copy Table/.test(content)) fail('Expected "Copy Table" label in ChatWindow')

// Ensure code copy button exists
if (!/navigator\.clipboard\.writeText\(markdownTable\)|navigator\.clipboard\.writeText\(String\(children\)\)/.test(content)) {
  fail('Expected clipboard writeText usage for code/table copy in ChatWindow')
}

// Ensure MessageBubble handles truncation
if (!/needsTruncation/.test(content) || !/Show More/.test(content)) fail('Expected truncation/Show More support in ChatWindow')

console.log('Regex-based checks passed')
process.exit(0)
