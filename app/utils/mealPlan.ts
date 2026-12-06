import type { MealPlanEntry, MealSlot } from '~/types'

export const MEAL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack']

const SLOT_RANK: Record<MealSlot, number> = {
  breakfast: 0,
  lunch: 1,
  dinner: 2,
  snack: 3,
}

export interface DayMeals {
  day: string
  entries: MealPlanEntry[]
}

function compareEntries(a: MealPlanEntry, b: MealPlanEntry): number {
  if (a.day !== b.day) {
    return a.day < b.day ? -1 : 1
  }
  const bySlot = SLOT_RANK[a.slot] - SLOT_RANK[b.slot]
  if (bySlot !== 0) {
    return bySlot
  }
  return a.recipe_title.localeCompare(b.recipe_title)
}

export function groupMealsByDay(entries: MealPlanEntry[], days: string[]): DayMeals[] {
  return days.map((day) => ({
    day,
    entries: entries.filter((entry) => entry.day === day).sort(compareEntries),
  }))
}
