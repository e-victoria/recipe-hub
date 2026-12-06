import type { Locale, RecipeCreate, RecipeDetail, RecipeUpdate } from '~/types'

export interface RecipeFormValues {
  locale: Locale
  title: string
  description: string
  servings: number | string | null
  prepMinutes: number | string | null
  cookMinutes: number | string | null
  // One entry per line.
  ingredients: string
  steps: string
}

export function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

// A cleared number input holds '' (or null), which means "not set" for the API.
function toNumberOrNull(value: number | string | null): number | null {
  if (value === null || value === '') {
    return null
  }
  return Number(value)
}

export function buildRecipePayload(form: RecipeFormValues): RecipeCreate {
  return {
    servings: toNumberOrNull(form.servings),
    prep_minutes: toNumberOrNull(form.prepMinutes),
    cook_minutes: toNumberOrNull(form.cookMinutes),
    translations: [translationFromForm(form)],
  }
}

export function recipeToForm(recipe: RecipeDetail): RecipeFormValues {
  return {
    locale: recipe.locale,
    title: recipe.title,
    description: recipe.description ?? '',
    servings: recipe.servings,
    prepMinutes: recipe.prep_minutes,
    cookMinutes: recipe.cook_minutes,
    ingredients: recipe.ingredients.join('\n'),
    steps: recipe.steps.join('\n'),
  }
}

export function buildRecipeUpdate(form: RecipeFormValues): RecipeUpdate {
  return {
    servings: toNumberOrNull(form.servings),
    prep_minutes: toNumberOrNull(form.prepMinutes),
    cook_minutes: toNumberOrNull(form.cookMinutes),
    translation: translationFromForm(form),
  }
}

function translationFromForm(form: RecipeFormValues) {
  return {
    locale: form.locale,
    title: form.title.trim(),
    description: form.description.trim() || null,
    ingredients: splitLines(form.ingredients),
    steps: splitLines(form.steps),
  }
}
