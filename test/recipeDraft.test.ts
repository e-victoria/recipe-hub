import { describe, expect, it } from 'vitest'
import type { RecipeDraft } from '../app/types'
import { draftToForm } from '../app/utils/recipeDraft'
import { recipeAssistantErrorKey } from '../app/utils/httpError'

const filled: RecipeDraft = {
  title: 'Lentil soup',
  description: 'A weeknight pot.',
  servings: 4,
  prep_minutes: 15,
  cook_minutes: 30,
  ingredients: ['200 g lentils', '1 onion'],
  steps: ['Soften the onion', 'Simmer the lentils'],
}

describe('draftToForm', () => {
  it('copies filled fields and joins ingredient and step lines', () => {
    expect(draftToForm(filled)).toEqual({
      title: 'Lentil soup',
      description: 'A weeknight pot.',
      servings: 4,
      prepMinutes: 15,
      cookMinutes: 30,
      ingredients: '200 g lentils\n1 onion',
      steps: 'Soften the onion\nSimmer the lentils',
    })
  })

  it('turns a null description, servings and times into empty fields', () => {
    expect(draftToForm({
      ...filled,
      description: null,
      servings: null,
      prep_minutes: null,
      cook_minutes: null,
      ingredients: [],
      steps: [],
    })).toEqual({
      title: 'Lentil soup',
      description: '',
      servings: '',
      prepMinutes: '',
      cookMinutes: '',
      ingredients: '',
      steps: '',
    })
  })
})

describe('recipeAssistantErrorKey', () => {
  it('maps assistant failures onto translation keys', () => {
    expect(recipeAssistantErrorKey(503)).toBe('assistant.error.unavailable')
    expect(recipeAssistantErrorKey(429)).toBe('assistant.error.tooMany')
    expect(recipeAssistantErrorKey(422)).toBe('assistant.error.invalid')
    expect(recipeAssistantErrorKey(502)).toBe('assistant.error.generic')
    expect(recipeAssistantErrorKey(undefined)).toBe('assistant.error.generic')
  })
})
