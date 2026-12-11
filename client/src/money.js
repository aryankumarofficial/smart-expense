const maxPaise = BigInt(Number.MAX_SAFE_INTEGER)
const rupees = new Intl.NumberFormat('en-IN')

export function parseRupees(input) {
  const value = input.trim()
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) {
    throw new Error('Enter an amount in rupees with up to two decimal places.')
  }
  const [whole, fraction = ''] = value.split('.')
  const paise = BigInt(whole || '0') * 100n + BigInt(fraction.padEnd(2, '0'))
  if (paise > maxPaise) throw new Error('The amount is too large.')
  return Number(paise)
}

function moneyParts(paise) {
  const value = BigInt(paise)
  const magnitude = value < 0n ? -value : value
  return {
    value,
    whole: magnitude / 100n,
    fraction: String(magnitude % 100n).padStart(2, '0'),
  }
}

export function rupeeInput(paise) {
  const { value, whole, fraction } = moneyParts(paise)
  return `${value < 0n ? '-' : ''}${whole}.${fraction}`
}

export function formatMoney(paise, signed = false) {
  const { value, whole, fraction } = moneyParts(paise)
  const sign = value < 0n ? '−' : signed && value > 0n ? '+' : ''
  return `${sign}₹${rupees.format(whole)}.${fraction}`
}
