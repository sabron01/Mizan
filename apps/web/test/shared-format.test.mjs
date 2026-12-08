import test from 'node:test'
import assert from 'node:assert/strict'
import { formatAmount, formatDate, INVOICE_STATUS_LABELS, PERMISSION_BY_CODE, ROLE_DEFAULT_PERMISSIONS } from '@mizan/shared'

test('formatAmount formats DT with 3 decimals in FR and AR', () => {
  const fr = formatAmount(12.5, 'fr')
  const ar = formatAmount(12.5, 'ar')
  assert.match(fr, /12[.,]500/)
  assert.match(fr, /DT/)
  assert.match(ar, /12[.,]500/)
})

test('formatDate formats ISO dates in FR and AR', () => {
  assert.ok(formatDate('2026-04-05', 'fr').includes('2026'))
  assert.ok(formatDate('2026-04-05', 'ar').includes('2026'))
})

test('invoice statuses have bilingual FR and AR labels', () => {
  for (const [status, labels] of Object.entries(INVOICE_STATUS_LABELS)) {
    assert.ok(labels.fr && labels.ar, `Missing FR/AR label for ${status}`)
  }
})

test('role permissions only reference known permissions and preserve separation of duties', () => {
  for (const [role, perms] of Object.entries(ROLE_DEFAULT_PERMISSIONS)) {
    for (const perm of perms) {
      assert.ok(perm in PERMISSION_BY_CODE, `Unknown permission ${perm} in role ${role}`)
    }
  }
  assert.equal(ROLE_DEFAULT_PERMISSIONS.finance_agent.includes('invoices.validate'), false)
  assert.equal(ROLE_DEFAULT_PERMISSIONS.service_manager.includes('invoices.create'), false)
})
