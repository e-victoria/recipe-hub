import { describe, expect, it } from 'vitest'
import type { Nutrition } from '../app/types'
import {
  buildNutritionUpdate,
  listedMacros,
  needsNutritionFill,
  nutritionToForm,
  type NutritionFormValues,
} from '../app/utils/nutritionForm'

function form(overrides: Partial<NutritionFormValues> = {}): NutritionFormValues {
  return {
    basis: 'serving',
    calories_kcal: '',
    protein_g: '',
    fat_g: '',
    carbohydrate_g: '',
    fiber_g: '',
    micronutrients: {
      sodium_mg: '',
      potassium_mg: '',
      calcium_mg: '',
      iron_mg: '',
      vitamin_a_ug: '',
      vitamin_c_mg: '',
      vitamin_d_ug: '',
    },
    ...overrides,
  }
}

const estimated: Nutrition = {
  basis: 'recipe',
  source: 'estimated',
  calories_kcal: 800,
  protein_g: 30,
  fat_g: null,
  carbohydrate_g: 90,
  fiber_g: 12,
  micronutrients: [{ code: 'iron_mg', amount: 4 }],
}

describe('nutritionToForm', () => {
  it('starts from an empty per-serving form when nutrition is missing', () => {
    const values = nutritionToForm(null)
    expect(values.basis).toBe('serving')
    expect(values.calories_kcal).toBe('')
    expect(values.micronutrients.iron_mg).toBe('')
  })

  it('copies basis, numbers and micronutrients into text fields', () => {
    const values = nutritionToForm(estimated)
    expect(values.basis).toBe('recipe')
    expect(values.calories_kcal).toBe('800')
    expect(values.fat_g).toBe('')
    expect(values.micronutrients.iron_mg).toBe('4')
    expect(values.micronutrients.sodium_mg).toBe('')
  })
})

describe('buildNutritionUpdate', () => {
  it('sends null for blank macros and omits blank micronutrients', () => {
    expect(buildNutritionUpdate(form({
      basis: 'recipe',
      calories_kcal: '180',
      protein_g: '12.5',
      micronutrients: { ...form().micronutrients, sodium_mg: '0', iron_mg: '  ' },
    }))).toEqual({
      ok: true,
      value: {
        basis: 'recipe',
        calories_kcal: 180,
        protein_g: 12.5,
        fat_g: null,
        carbohydrate_g: null,
        fiber_g: null,
        micronutrients: [{ code: 'sodium_mg', amount: 0 }],
      },
    })
  })

  it('does not produce a payload when a number is negative', () => {
    expect(buildNutritionUpdate(form({ fat_g: '-1' }))).toEqual({ ok: false })
    expect(buildNutritionUpdate(form({
      micronutrients: { ...form().micronutrients, vitamin_c_mg: '-2' },
    }))).toEqual({ ok: false })
    expect(buildNutritionUpdate(form({ calories_kcal: '12.5' }))).toEqual({ ok: false })
  })
})

describe('needsNutritionFill', () => {
  it('asks for an estimate only when ingredients exist and nutrition does not', () => {
    expect(needsNutritionFill(['200 g flour'], null)).toBe(true)
    expect(needsNutritionFill(['  '], null)).toBe(false)
    expect(needsNutritionFill([], null)).toBe(false)
    expect(needsNutritionFill(['200 g flour'], estimated)).toBe(false)
  })
})

describe('listedMacros', () => {
  it('drops null macros and keeps the rest', () => {
    expect(listedMacros(estimated)).toEqual([
      { key: 'calories_kcal', value: 800 },
      { key: 'protein_g', value: 30 },
      { key: 'carbohydrate_g', value: 90 },
      { key: 'fiber_g', value: 12 },
    ])
  })
})
