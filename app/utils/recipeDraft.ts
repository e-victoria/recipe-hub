import type { RecipeDraft } from '~/types'
import type { RecipeFormValues } from './recipeForm'

export type DraftFormFields = Pick<
  RecipeFormValues,
  'title' | 'description' | 'servings' | 'prepMinutes' | 'cookMinutes' | 'ingredients' | 'steps'
>

function emptyNumber(value: number | null): number | '' {
  return value === null ? '' : value
}

// Fills the new-recipe form. Nothing is saved: the user edits and submits the form.
export function draftToForm(draft: RecipeDraft): DraftFormFields {
  return {
    title: draft.title,
    description: draft.description ?? '',
    servings: emptyNumber(draft.servings),
    prepMinutes: emptyNumber(draft.prep_minutes),
    cookMinutes: emptyNumber(draft.cook_minutes),
    ingredients: draft.ingredients.join('\n'),
    steps: draft.steps.join('\n'),
  }
}
