import assert from 'node:assert/strict'
import test from 'node:test'
import { formatMoney, parseRupees, rupeeInput } from '../src/money.js'

test('parses decimal rupees without losing paise', () => {
  assert.equal(parseRupees('900'), 90_000)
  assert.equal(parseRupees(' .29 '), 29)
  assert.equal(parseRupees('1.01'), 101)
  assert.equal(parseRupees('90071992547409.91'), Number.MAX_SAFE_INTEGER)
  for (const input of ['1.001', '-1', '1e2', '', '90071992547409.92']) assert.throws(() => parseRupees(input))
})

test('formats numeric and string paise using exact Indian currency grouping', () => {
  assert.equal(formatMoney(60_000, true), '+₹600.00')
  assert.equal(formatMoney('-10001', true), '−₹100.01')
  assert.equal(formatMoney('9007199254740993'), '₹9,00,71,99,25,47,409.93')
  assert.equal(rupeeInput('9007199254740993'), '90071992547409.93')
})
