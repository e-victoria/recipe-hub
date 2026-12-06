import { describe, expect, it } from 'vitest'
import type { FamilyMember } from '../app/types'
import { buildFamilyWrite, emptyFamilyForm, memberToForm } from '../app/utils/familyForm'

const member: FamilyMember = {
  id: '00000000-0000-0000-0000-000000000010',
  name: 'Ada',
  preferences: null,
  daily_calories: 1800,
  health_conditions: 'Low salt',
  created_at: '2026-01-01T00:00:00Z',
}

describe('memberToForm', () => {
  it('turns missing text into empty fields', () => {
    expect(memberToForm(member)).toEqual({
      name: 'Ada',
      preferences: '',
      dailyCalories: '1800',
      healthConditions: 'Low salt',
    })
  })
})

describe('buildFamilyWrite', () => {
  it('sends null for blank optional text and calories', () => {
    expect(buildFamilyWrite({
      name: '  Bea ',
      preferences: '  ',
      dailyCalories: '',
      healthConditions: '',
    })).toEqual({
      name: 'Bea',
      preferences: null,
      daily_calories: null,
      health_conditions: null,
    })
  })

  it('keeps preferences, conditions and a calorie number', () => {
    expect(buildFamilyWrite({
      name: 'Ada',
      preferences: 'No coriander',
      dailyCalories: '0',
      healthConditions: 'Low salt',
    })).toEqual({
      name: 'Ada',
      preferences: 'No coriander',
      daily_calories: 0,
      health_conditions: 'Low salt',
    })
  })

  it('does not produce a payload without a name or with a negative calorie number', () => {
    expect(buildFamilyWrite(emptyFamilyForm())).toBeNull()
    expect(buildFamilyWrite({ ...emptyFamilyForm(), name: 'Ada', dailyCalories: '-5' })).toBeNull()
    expect(buildFamilyWrite({ ...emptyFamilyForm(), name: 'Ada', dailyCalories: '1.5' })).toBeNull()
  })
})
