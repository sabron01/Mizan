import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const fr = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/messages/fr.json'), 'utf8'))
const ar = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/messages/ar.json'), 'utf8'))

function flattenKeys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? flattenKeys(v, prefix ? `${prefix}.${k}` : k)
      : [[prefix ? `${prefix}.${k}` : k, v]],
  )
}

function walkSourceFiles(dir) {
  const files = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...walkSourceFiles(full))
    else if (full.endsWith('.ts') || full.endsWith('.tsx')) files.push(full)
  }
  return files
}

test('FR and AR translation catalogs have exact key parity and no corrupted strings', () => {
  const frEntries = flattenKeys(fr)
  const arEntries = flattenKeys(ar)
  const frMap = new Map(frEntries)
  const arMap = new Map(arEntries)

  const missingInAr = [...frMap.keys()].filter((k) => !arMap.has(k))
  const missingInFr = [...arMap.keys()].filter((k) => !frMap.has(k))

  assert.deepEqual(missingInAr, [], `Missing keys in ar.json: ${missingInAr.join(', ')}`)
  assert.deepEqual(missingInFr, [], `Missing keys in fr.json: ${missingInFr.join(', ')}`)

  for (const [key, value] of [...frEntries, ...arEntries]) {
    assert.equal(typeof value, 'string', `${key} must be a string`)
    assert.ok(value.trim().length > 0, `${key} must not be empty`)
    assert.equal(/\?{2,}|[A-Za-z]\?[A-Za-z]/.test(value), false, `${key} has corrupted '?' text: ${value}`)
  }
})

test('all static translation keys referenced in apps/web/src exist in FR and AR', () => {
  const files = walkSourceFiles(path.join(ROOT, 'src'))
  const missing = []

  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
    const namespaces = {}
    for (const m of text.matchAll(/(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:getTranslations|useTranslations)\(['"]([^'"]+)['"]\)/g)) {
      namespaces[m[1]] = m[2]
    }
    for (const [fn, ns] of Object.entries(namespaces)) {
      const re = new RegExp(`\\b${fn}\\((['"])([a-zA-Z0-9_.-]+)\\1`, 'g')
      for (const m of text.matchAll(re)) {
        const key = m[2]
        if (!fr[ns] || !(key in fr[ns]) || !ar[ns] || !(key in ar[ns])) {
          missing.push(`${path.relative(ROOT, file)}: ${ns}.${key}`)
        }
      }
    }
  }

  assert.deepEqual(missing, [], `Missing translation keys:\n${missing.join('\n')}`)
})
