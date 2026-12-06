import { describe, expect, it } from 'vitest'
import { blankToNull, parseOptionalAmount, parseOptionalInt } from '../app/utils/numbers'
import { errorDetail, statusCodeOf } from '../app/utils/httpError'

describe('parseOptionalAmount', () => {
  it('treats a blank field as unset', () => {
    expect(parseOptionalAmount('')).toBeNull()
    expect(parseOptionalAmount('   ')).toBeNull()
  })

  it('keeps zero and fractional amounts', () => {
    expect(parseOptionalAmount('0')).toBe(0)
    expect(parseOptionalAmount('12.5')).toBe(12.5)
  })

  it('accepts a number from a number input', () => {
    expect(parseOptionalAmount(1800)).toBe(1800)
    expect(parseOptionalInt(1800)).toBe(1800)
    expect(parseOptionalInt(12.5)).toBeUndefined()
  })

  it('rejects negatives and junk so they are not sent', () => {
    expect(parseOptionalAmount('-1')).toBeUndefined()
    expect(parseOptionalAmount('-0.1')).toBeUndefined()
    expect(parseOptionalAmount('abc')).toBeUndefined()
  })
})

describe('parseOptionalInt', () => {
  it('accepts whole numbers and rejects fractions', () => {
    expect(parseOptionalInt('')).toBeNull()
    expect(parseOptionalInt('20')).toBe(20)
    expect(parseOptionalInt('12.5')).toBeUndefined()
    expect(parseOptionalInt('-3')).toBeUndefined()
  })
})

describe('blankToNull', () => {
  it('drops blank text and keeps the rest', () => {
    expect(blankToNull('  ')).toBeNull()
    expect(blankToNull(' no nuts ')).toBe('no nuts')
  })
})

describe('http errors', () => {
  it('reads a status and a string detail', () => {
    const error = { statusCode: 422, data: { detail: 'servings unknown' } }
    expect(statusCodeOf(error)).toBe(422)
    expect(errorDetail(error)).toBe('servings unknown')
  })

  it('ignores a missing or non-string detail', () => {
    expect(statusCodeOf(null)).toBeUndefined()
    expect(errorDetail({ statusCode: 422, data: { detail: [{ msg: 'bad' }] } })).toBeUndefined()
    expect(errorDetail({ statusCode: 500 })).toBeUndefined()
  })
})
