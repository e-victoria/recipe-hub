// Number inputs hand Vue a number, text inputs a string. Blank means "not set".
// A negative or non-numeric value is invalid, so the caller does not send it.
export function parseOptionalAmount(raw: string | number | null | undefined): number | null | undefined {
  if (raw == null) {
    return null
  }
  const text = String(raw).trim()
  if (text === '') {
    return null
  }
  const value = Number(text)
  if (!Number.isFinite(value) || value < 0) {
    return undefined
  }
  return value
}

export function parseOptionalInt(raw: string | number | null | undefined): number | null | undefined {
  const value = parseOptionalAmount(raw)
  if (value == null) {
    return value
  }
  if (!Number.isInteger(value)) {
    return undefined
  }
  return value
}

export function blankToNull(raw: string | null | undefined): string | null {
  if (raw == null) {
    return null
  }
  const text = raw.trim()
  return text === '' ? null : text
}
