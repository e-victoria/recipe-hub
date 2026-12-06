<script setup lang="ts">
import type { FamilyMember, MealPlanCreate, MealPlanEntry, MealPlanUpdate, MealSlot, RecipeSummary } from '~/types'
import { statusCodeOf } from '~/utils/httpError'
import { MEAL_SLOTS, groupMealsByDay } from '~/utils/mealPlan'
import { parseOptionalInt } from '~/utils/numbers'
import { addDays, formatDay, formatWeekRange, localISODate, weekContaining } from '~/utils/week'

const { t, locale } = useI18n()
const localePath = useLocalePath()
useHead({ title: () => `${t('plan.title')} · ${t('app.name')}` })

const anchor = ref(localISODate())
const week = computed(() => weekContaining(anchor.value))
const today = localISODate()
const view = ref<'calendar' | 'list'>('calendar')

const familyFetch = useFetch<FamilyMember[]>('/family', { baseURL: '/api' })
const recipePageSize = 100
const recipeFetch = useFetch<RecipeSummary[]>('/recipes', {
  baseURL: '/api',
  query: computed(() => ({ locale: locale.value, limit: recipePageSize })),
})
const extraRecipes = ref<RecipeSummary[]>([])
const planFetch = useFetch<MealPlanEntry[]>('/meal-plan', {
  baseURL: '/api',
  query: computed(() => ({
    start: week.value.start,
    end: week.value.end,
    locale: locale.value,
  })),
})

const [
  { data: members, error: familyError, refresh: refreshFamily },
  { data: recipes, error: recipeError, refresh: refreshRecipes },
  { data: entries, error: planError, status, refresh: refreshPlan },
] = await Promise.all([familyFetch, recipeFetch, planFetch])

const allRecipes = computed(() => [...(recipes.value ?? []), ...extraRecipes.value])
const days = computed(() => groupMealsByDay(entries.value ?? [], week.value.days))
const loadFailed = computed(() => Boolean(familyError.value || recipeError.value || planError.value))

const draft = reactive({
  day: week.value.start,
  memberId: '',
  slot: 'dinner' as MealSlot,
  recipeSlug: '',
  servings: '',
})
const adding = ref(false)
const editingId = ref<string | null>(null)
const removingId = ref<string | null>(null)
const addErrorKey = ref<string | null>(null)

watch(() => week.value.start, (start) => {
  if (draft.day < week.value.start || draft.day > week.value.end) {
    draft.day = start
  }
})

function memberName(id: string) {
  return members.value?.find((member) => member.id === id)?.name ?? t('plan.unknownMember')
}

function weekdayLabel(iso: string, style: 'short' | 'long') {
  return formatDay(iso, locale.value, {
    weekday: style,
    day: 'numeric',
    month: style === 'long' ? 'long' : undefined,
  })
}

async function loadRemainingRecipes() {
  const first = recipes.value?.length ?? 0
  if (first < recipePageSize) {
    extraRecipes.value = []
    return
  }
  const pages: RecipeSummary[] = []
  let offset = first
  while (offset < 5000) {
    const page = await $fetch<RecipeSummary[]>('/recipes', {
      baseURL: '/api',
      query: { locale: locale.value, limit: recipePageSize, offset },
    })
    pages.push(...page)
    if (page.length < recipePageSize) {
      break
    }
    offset += page.length
  }
  extraRecipes.value = pages
}

async function reload() {
  extraRecipes.value = []
  await Promise.all([refreshFamily(), refreshRecipes(), refreshPlan()])
  await loadRemainingRecipes()
}

onMounted(() => {
  loadRemainingRecipes()
})

function startEdit(entry: MealPlanEntry) {
  editingId.value = entry.id
  draft.day = entry.day
  draft.memberId = entry.member_id
  draft.slot = entry.slot
  draft.recipeSlug = entry.recipe_slug
  draft.servings = entry.servings == null ? '' : String(entry.servings)
  addErrorKey.value = null
}

function cancelEdit() {
  editingId.value = null
  draft.servings = ''
  addErrorKey.value = null
}

async function addMeal() {
  if (draft.day < week.value.start || draft.day > week.value.end || !draft.memberId || !draft.recipeSlug) {
    addErrorKey.value = 'plan.error.invalid'
    return
  }
  const servings = parseOptionalInt(draft.servings)
  if (servings === undefined || (servings !== null && servings < 1)) {
    addErrorKey.value = 'plan.error.invalid'
    return
  }
  adding.value = true
  addErrorKey.value = null
  try {
    const body = {
      member_id: draft.memberId,
      recipe_slug: draft.recipeSlug,
      day: draft.day,
      slot: draft.slot,
      servings,
    }
    if (editingId.value) {
      await $fetch(`/meal-plan/${editingId.value}`, {
        baseURL: '/api',
        method: 'PUT',
        body: body satisfies MealPlanUpdate,
      })
      editingId.value = null
    } else {
      await $fetch('/meal-plan', {
        baseURL: '/api',
        method: 'POST',
        body: body satisfies MealPlanCreate,
      })
    }
    draft.servings = ''
    await refreshPlan()
  } catch (error) {
    const code = statusCodeOf(error)
    addErrorKey.value = code === 409
      ? 'plan.error.conflict'
      : code === 404
        ? 'plan.error.missing'
        : code === 422
          ? 'plan.error.invalid'
          : 'plan.error.generic'
  } finally {
    adding.value = false
  }
}

async function removeMeal(id: string) {
  if (removingId.value) {
    return
  }
  removingId.value = id
  addErrorKey.value = null
  try {
    await $fetch(`/meal-plan/${id}`, { baseURL: '/api', method: 'DELETE' })
    await refreshPlan()
  } catch (error) {
    addErrorKey.value = statusCodeOf(error) === 404 ? 'plan.error.missing' : 'plan.error.generic'
  } finally {
    removingId.value = null
  }
}
</script>

<template>
  <section class="plan">
    <h1 class="page-title">{{ t('plan.title') }}</h1>

    <div class="toolbar">
      <div class="week-nav">
        <button class="button secondary" type="button" @click="anchor = addDays(week.start, -7)">
          {{ t('plan.prev') }}
        </button>
        <p class="week-label">{{ formatWeekRange(week.start, week.end, locale) }}</p>
        <button class="button secondary" type="button" @click="anchor = addDays(week.start, 7)">
          {{ t('plan.next') }}
        </button>
        <button class="button secondary" type="button" @click="anchor = localISODate()">
          {{ t('plan.thisWeek') }}
        </button>
      </div>
      <div class="modes" role="group" :aria-label="t('plan.view.label')">
        <button type="button" :class="{ active: view === 'calendar' }" :aria-pressed="view === 'calendar'" @click="view = 'calendar'">
          {{ t('plan.view.calendar') }}
        </button>
        <button type="button" :class="{ active: view === 'list' }" :aria-pressed="view === 'list'" @click="view = 'list'">
          {{ t('plan.view.list') }}
        </button>
      </div>
    </div>

    <div v-if="loadFailed" class="state" role="alert">
      <p class="state-title">{{ t('plan.error.load') }}</p>
      <p class="state-hint">{{ t('recipes.error.hint') }}</p>
      <button class="button secondary" type="button" :disabled="status === 'pending'" @click="reload()">
        {{ t('recipes.error.retry') }}
      </button>
    </div>

    <template v-else>
      <p v-if="addErrorKey" class="error" role="alert">{{ t(addErrorKey) }}</p>

      <div v-if="view === 'calendar'" class="week-scroll">
        <div class="calendar">
          <section v-for="day in days" :key="day.day" class="day" :class="{ today: day.day === today }">
            <h2>{{ weekdayLabel(day.day, 'short') }}</h2>
            <p v-if="!day.entries.length" class="empty-day">{{ t('plan.emptyDay') }}</p>
            <PlanMeal
              v-for="entry in day.entries"
              :key="entry.id"
              :entry="entry"
              :member-name="memberName(entry.member_id)"
              :busy="removingId === entry.id"
              @edit="startEdit(entry)"
              @remove="removeMeal(entry.id)"
            />
          </section>
        </div>
      </div>

      <div v-else class="list">
        <section v-for="day in days" :key="day.day" class="day-block" :class="{ today: day.day === today }">
          <h2>{{ weekdayLabel(day.day, 'long') }}</h2>
          <p v-if="!day.entries.length" class="empty-day">{{ t('plan.emptyDay') }}</p>
          <PlanMeal
            v-for="entry in day.entries"
            :key="entry.id"
            :entry="entry"
            :member-name="memberName(entry.member_id)"
            :busy="removingId === entry.id"
            @edit="startEdit(entry)"
            @remove="removeMeal(entry.id)"
          />
        </section>
      </div>

      <div v-if="!members?.length" class="notice">
        <p class="state-title">{{ t('plan.noFamily.title') }}</p>
        <p class="state-hint">{{ t('plan.noFamily.hint') }}</p>
        <NuxtLink class="button" :to="localePath('/family')">{{ t('plan.noFamily.link') }}</NuxtLink>
      </div>

      <div v-if="!allRecipes.length" class="notice">
        <p class="state-title">{{ t('plan.noRecipes.title') }}</p>
        <p class="state-hint">{{ t('plan.noRecipes.hint') }}</p>
        <NuxtLink class="button" :to="localePath('/recipes/new')">{{ t('plan.noRecipes.link') }}</NuxtLink>
      </div>

      <form v-if="members?.length && allRecipes.length" class="form" @submit.prevent="addMeal">
        <h2>{{ editingId ? t('plan.edit.title') : t('plan.add.title') }}</h2>
        <div class="grid">
          <label class="field">
            <span>{{ t('plan.add.day') }}</span>
            <input v-model="draft.day" type="date" required :min="week.start" :max="week.end" />
          </label>
          <label class="field">
            <span>{{ t('plan.add.member') }}</span>
            <select v-model="draft.memberId" required>
              <option value="" disabled>{{ t('plan.add.member') }}</option>
              <option v-for="member in members" :key="member.id" :value="member.id">{{ member.name }}</option>
            </select>
          </label>
          <label class="field">
            <span>{{ t('plan.add.slot') }}</span>
            <select v-model="draft.slot">
              <option v-for="slot in MEAL_SLOTS" :key="slot" :value="slot">{{ t(`plan.slots.${slot}`) }}</option>
            </select>
          </label>
          <label class="field">
            <span>{{ t('plan.add.recipe') }}</span>
            <select v-model="draft.recipeSlug" required>
              <option value="" disabled>{{ t('plan.add.recipe') }}</option>
              <option v-for="recipe in allRecipes" :key="recipe.id" :value="recipe.slug">{{ recipe.title }}</option>
            </select>
          </label>
          <label class="field">
            <span>{{ t('plan.add.servings') }}</span>
            <input v-model="draft.servings" type="number" min="1" step="1" />
            <small>{{ t('plan.add.servingsHint') }}</small>
          </label>
        </div>
        <div class="actions">
          <button class="button" type="submit" :disabled="adding">
            {{ adding
              ? t(editingId ? 'plan.edit.saving' : 'plan.add.saving')
              : t(editingId ? 'plan.edit.submit' : 'plan.add.submit') }}
          </button>
          <button v-if="editingId" class="text-button" type="button" :disabled="adding" @click="cancelEdit">
            {{ t('recipeNew.cancel') }}
          </button>
        </div>
      </form>
    </template>
  </section>
</template>

<style scoped>
.plan {
  padding: 2.5rem 0 4rem;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin: 1.75rem 0 1.5rem;
}

.week-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.week-label {
  margin: 0;
  min-width: 10rem;
  font-weight: 600;
  text-align: center;
}

.modes {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.modes button {
  padding: 0.35rem 0.8rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: transparent;
  color: var(--color-muted);
  font: inherit;
  cursor: pointer;
}

.modes button.active {
  border-color: var(--color-text);
  background: var(--color-text);
  color: var(--color-on-accent);
}

.week-scroll {
  overflow-x: auto;
  max-width: 100%;
}

.calendar {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.75rem;
}

.day,
.day-block {
  min-width: 0;
}

@media (max-width: 720px) {
  .calendar {
    grid-template-columns: repeat(7, minmax(8.5rem, 1fr));
    width: max-content;
    min-width: 100%;
  }

  .day {
    min-width: 8.5rem;
  }
}

.day h2,
.day-block h2,
.form h2 {
  margin: 0 0 0.5rem;
  font-size: 0.95rem;
}

.today h2 {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.empty-day {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.875rem;
}

.list {
  display: grid;
  gap: 1.75rem;
}

.notice {
  margin-top: 2.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
}

.notice .button {
  margin-top: 1rem;
}

.form {
  display: grid;
  gap: 1.25rem;
  margin-top: 2.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
}

.form h2 {
  font-size: 1.125rem;
}

.actions {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.text-button {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-muted);
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.text-button:hover:not(:disabled) {
  color: var(--color-text);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
}

.error {
  margin: 0 0 1rem;
}
</style>
