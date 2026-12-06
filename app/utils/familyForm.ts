import type { FamilyMember, FamilyMemberWrite } from '~/types'
import { blankToNull, parseOptionalInt } from './numbers'

export interface FamilyFormValues {
  name: string
  preferences: string
  // A number input gives Vue a number once the field has a value.
  dailyCalories: string | number
  healthConditions: string
}

export function emptyFamilyForm(): FamilyFormValues {
  return { name: '', preferences: '', dailyCalories: '', healthConditions: '' }
}

export function memberToForm(member: FamilyMember): FamilyFormValues {
  return {
    name: member.name,
    preferences: member.preferences ?? '',
    dailyCalories: member.daily_calories == null ? '' : String(member.daily_calories),
    healthConditions: member.health_conditions ?? '',
  }
}

// Null means the form is not valid, so the request is not sent.
export function buildFamilyWrite(form: FamilyFormValues): FamilyMemberWrite | null {
  const name = form.name.trim()
  if (!name) {
    return null
  }
  const calories = parseOptionalInt(form.dailyCalories)
  if (calories === undefined) {
    return null
  }
  return {
    name,
    preferences: blankToNull(form.preferences),
    daily_calories: calories,
    health_conditions: blankToNull(form.healthConditions),
  }
}
