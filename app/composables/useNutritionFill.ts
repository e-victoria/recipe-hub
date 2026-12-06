import type { Locale, Nutrition } from '~/types'
import { needsNutritionFill } from '~/utils/nutritionForm'

export function useNutritionFill() {
  async function fillMissingNutrition(
    slug: string,
    locale: Locale,
    ingredients: readonly string[],
    nutrition: Nutrition | null | undefined,
  ): Promise<boolean> {
    if (!needsNutritionFill(ingredients, nutrition)) {
      return true
    }
    try {
      await $fetch(`/recipes/${encodeURIComponent(slug)}/nutrition/estimate`, {
        baseURL: '/api',
        method: 'POST',
        query: { locale },
      })
      return true
    } catch {
      return false
    }
  }

  return { fillMissingNutrition }
}
