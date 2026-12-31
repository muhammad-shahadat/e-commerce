export const formatCurrency = (value, settings) => {
  const amount = Number(value)
  const safeAmount = Number.isFinite(amount) ? amount : 0
  const symbol = settings?.currency_symbol || '$'
  const code = settings?.currency_code

  return `${symbol}${safeAmount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}${code && code !== '$' ? ` ${code}` : ''}`
}
