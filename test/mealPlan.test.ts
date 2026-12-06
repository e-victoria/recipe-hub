import { describe, expect, it } from 'vitest'
import type { MealPlanEntry } from '../app/types'
import { groupMealsByDay, MEAL_SLOTS } from '../app/utils/mealPlan'
import { labelText } from '../app/utils/labels'

function entry(overrides: Partial<MealPlanEntry>): MealPlanEntry {
  return {
    id: '00000000-0000-0000-0000-000000000020',
    member_id: '00000000-0000-0000-0000-000000000010',
    recipe_id: '00000000-0000-0000-0000-000000000001',
    recipe_slug: 'soup',
    recipe_title: 'Soup',
    day: '2026-12-01',
    slot: 'dinner',
    servings: null,
    ...overrides,
  }
}

describe('groupMealsByDay', () => {
  it('orders slots breakfast, lunch, dinner, snack and skips other days', () => {
    const days = ['2026-11-30', '2026-12-01']
    const grouped = groupMealsByDay([
      entry({ id: '4', slot: 'snack', recipe_title: 'Nuts' }),
      entry({ id: '1', slot: 'lunch', recipe_title: 'Soup' }),
      entry({ id: '3', slot: 'dinner', recipe_title: 'Stew' }),
      entry({ id: '2', slot: 'breakfast', recipe_title: 'Oats' }),
      entry({ id: '9', day: '2026-12-02', slot: 'breakfast', recipe_title: 'Elsewhere' }),
    ], days)

    expect(MEAL_SLOTS).toEqual(['breakfast', 'lunch', 'dinner', 'snack'])
    expect(grouped.map((day) => day.day)).toEqual(days)
    expect(grouped[0]?.entries).toEqual([])
    expect(grouped[1]?.entries.map((item) => item.slot)).toEqual(['breakfast', 'lunch', 'dinner', 'snack'])
  })
})

describe('labelText', () => {
  const translate = (key: string) => `t:${key}`

  it('asks for a translation of a built-in and shows a custom name', () => {
    expect(labelText({ builtin: true, key: 'kids-friendly', name: null }, translate))
      .toBe('t:label.builtin.kids-friendly')
    expect(labelText({ builtin: false, key: 'weeknight', name: 'Weeknight' }, translate)).toBe('Weeknight')
  })

  it('falls back to the key when a custom label has no name', () => {
    expect(labelText({ builtin: false, key: 'weeknight', name: null }, translate)).toBe('weeknight')
  })
})
