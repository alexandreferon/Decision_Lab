import type { Currency } from './types'

export function formatCurrency(value: number, currency: Currency = 'EUR', compact = false) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    maximumFractionDigits: compact ? 1 : 0,
    notation: compact ? 'compact' : 'standard',
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatSignedCurrency(value: number, currency: Currency = 'EUR', compact = false) {
  const formatted = formatCurrency(Math.abs(value), currency, compact)
  if (Math.round(value) === 0) return formatted
  return `${value > 0 ? '+' : '−'}${formatted}`
}

export function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: digits }).format(
    Number.isFinite(value) ? value : 0,
  )
}

export function formatPct(value: number, digits = 1, signed = false) {
  const sign = signed && value > 0 ? '+' : ''
  return `${sign}${formatNumber(value, digits)} %`
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

export function formatMonthKey(key: string) {
  const [y, m] = key.split('-')
  return `${MONTHS[Number(m) - 1]} ${y.slice(2)}`
}
