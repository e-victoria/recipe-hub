import type { NutrientCode, Nutrition, NutritionBasis, NutritionUpdate } from '~/types'
import { parseOptionalAmount, parseOptionalInt } from './numbers'

export const NUTRIENT_CODES = [
  'sodium_mg',
  'potassium_mg',
  'calcium_mg',
  'iron_mg',
  'vitamin_a_ug',
  'vitamin_c_mg',
  'vitamin_d_ug',
] as const satisfies readonly NutrientCode[]

export const MACRO_FIELDS = [
  'calories_kcal',
  'protein_g',
  'fat_g',
  'carbohydrate_g',
  'fiber_g',
] as const

export type MacroField = (typeof MACRO_FIELDS)[number]

export interface NutritionFormValues {
  basis: NutritionBasis
  calories_kcal: string
  protein_g: string
  fat_g: string
  carbohydrate_g: string
  fiber_g: string
  micronutrients: Record<NutrientCode, string>
}

export interface ListedMacro {
  key: MacroField
  value: number
}

function emptyMicronutrients(): Record<NutrientCode, string> {
  return {
    sodium_mg: '',
    potassium_mg: '',
    calcium_mg: '',
    iron_mg: '',
    vitamin_a_ug: '',
    vitamin_c_mg: '',
    vitamin_d_ug: '',
  }
}

function amountText(value: number | null | undefined): string {
  return value == null ? '' : String(value)
}

export function nutritionToForm(nutrition: Nutrition | null): NutritionFormValues {
  const micronutrients = emptyMicronutrients()
  if (!nutrition) {
    return {
      basis: 'serving',
      calories_kcal: '',
      protein_g: '',
      fat_g: '',
      carbohydrate_g: '',
      fiber_g: '',
      micronutrients,
    }
  }
  for (const item of nutrition.micronutrients) {
    micronutrients[item.code] = String(item.amount)
  }
  return {
    basis: nutrition.basis,
    calories_kcal: amountText(nutrition.calories_kcal),
    protein_g: amountText(nutrition.protein_g),
    fat_g: amountText(nutrition.fat_g),
    carbohydrate_g: amountText(nutrition.carbohydrate_g),
    fiber_g: amountText(nutrition.fiber_g),
    micronutrients,
  }
}

export type NutritionParse =
  | { ok: true, value: NutritionUpdate }
  | { ok: false }

// An invalid number fails the whole form, so a negative value is never sent.
export function buildNutritionUpdate(form: NutritionFormValues): NutritionParse {
  const calories = parseOptionalInt(form.calories_kcal)
  const protein = parseOptionalAmount(form.protein_g)
  const fat = parseOptionalAmount(form.fat_g)
  const carbohydrate = parseOptionalAmount(form.carbohydrate_g)
  const fiber = parseOptionalAmount(form.fiber_g)
  if ([calories, protein, fat, carbohydrate, fiber].some((value) => value === undefined)) {
    return { ok: false }
  }

  const micronutrients: NutritionUpdate['micronutrients'] = []
  for (const code of NUTRIENT_CODES) {
    const amount = parseOptionalAmount(form.micronutrients[code] ?? '')
    if (amount === undefined) {
      return { ok: false }
    }
    if (amount !== null) {
      micronutrients.push({ code, amount })
    }
  }

  return {
    ok: true,
    value: {
      basis: form.basis,
      calories_kcal: calories ?? null,
      protein_g: protein ?? null,
      fat_g: fat ?? null,
      carbohydrate_g: carbohydrate ?? null,
      fiber_g: fiber ?? null,
      micronutrients,
    },
  }
}

/** True when a save should ask the assistant to fill nutrition in. */
export function needsNutritionFill(
  ingredients: readonly string[],
  nutrition: Nutrition | null | undefined,
): boolean {
  return nutrition == null && ingredients.some((line) => line.trim().length > 0)
}

export function listedMacros(nutrition: Nutrition): ListedMacro[] {
  const items: { key: MacroField, value: number | null | undefined }[] = [
    { key: 'calories_kcal', value: nutrition.calories_kcal },
    { key: 'protein_g', value: nutrition.protein_g },
    { key: 'fat_g', value: nutrition.fat_g },
    { key: 'carbohydrate_g', value: nutrition.carbohydrate_g },
    { key: 'fiber_g', value: nutrition.fiber_g },
  ]
  return items.filter((item): item is ListedMacro => item.value != null)
}
