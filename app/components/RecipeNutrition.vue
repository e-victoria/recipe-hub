<script setup lang="ts">
import type { Locale, Nutrition, NutritionEstimateRequest, NutritionUpdate } from '~/types'
import { recipeAssistantErrorKey, statusCodeOf } from '~/utils/httpError'
import {
  MACRO_FIELDS,
  NUTRIENT_CODES,
  buildNutritionUpdate,
  listedMacros,
  nutritionToForm,
  type NutritionFormValues,
} from '~/utils/nutritionForm'

const props = defineProps<{
  slug: string
  locale: Locale
  title: string
  servings: number | null
  ingredients: string[]
  nutrition: Nutrition | null
}>()
const emit = defineEmits<{ saved: [] }>()

const { t } = useI18n()
const editing = ref(false)
const estimating = ref(false)
const saving = ref(false)
const errorKey = ref<string | null>(null)
const form = reactive<NutritionFormValues>(nutritionToForm(props.nutrition))

const macros = computed(() => (props.nutrition ? listedMacros(props.nutrition) : []))

function applyForm(values: NutritionFormValues) {
  form.basis = values.basis
  form.calories_kcal = values.calories_kcal
  form.protein_g = values.protein_g
  form.fat_g = values.fat_g
  form.carbohydrate_g = values.carbohydrate_g
  form.fiber_g = values.fiber_g
  for (const code of NUTRIENT_CODES) {
    form.micronutrients[code] = values.micronutrients[code]
  }
}

function openEdit() {
  applyForm(nutritionToForm(props.nutrition))
  errorKey.value = null
  editing.value = true
}

function cancelEdit() {
  editing.value = false
  errorKey.value = null
}

async function estimate() {
  if (estimating.value) {
    return
  }
  estimating.value = true
  errorKey.value = null
  try {
    const result = await $fetch<Nutrition>('/assistant/nutrition', {
      baseURL: '/api',
      method: 'POST',
      body: {
        locale: props.locale,
        title: props.title,
        servings: props.servings,
        ingredients: props.ingredients,
      } satisfies NutritionEstimateRequest,
    })
    applyForm(nutritionToForm(result))
    editing.value = true
  } catch (error) {
    errorKey.value = recipeAssistantErrorKey(statusCodeOf(error))
  } finally {
    estimating.value = false
  }
}

async function save() {
  const parsed = buildNutritionUpdate(form)
  if (!parsed.ok) {
    errorKey.value = 'recipe.nutrition.error.invalid'
    return
  }
  saving.value = true
  errorKey.value = null
  try {
    await $fetch(`/recipes/${encodeURIComponent(props.slug)}/nutrition`, {
      baseURL: '/api',
      method: 'PUT',
      body: parsed.value satisfies NutritionUpdate,
    })
    editing.value = false
    emit('saved')
  } catch (error) {
    errorKey.value = statusCodeOf(error) === 422
      ? 'recipe.nutrition.error.invalid'
      : 'recipe.nutrition.error.generic'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="nutrition">
    <div class="section-head">
      <h2>{{ t('recipe.nutrition.title') }}</h2>
      <button v-if="!editing" class="text-button" type="button" @click="openEdit">
        {{ t('recipe.nutrition.edit') }}
      </button>
    </div>

    <p v-if="errorKey" class="error" role="alert">{{ t(errorKey) }}</p>

    <form v-if="editing" class="form" @submit.prevent="save">
      <label class="field">
        <span>{{ t('recipe.nutrition.basisLabel') }}</span>
        <select v-model="form.basis">
          <option value="serving">{{ t('recipe.nutrition.basis.serving') }}</option>
          <option value="recipe">{{ t('recipe.nutrition.basis.recipe') }}</option>
        </select>
      </label>

      <div class="grid">
        <label v-for="field in MACRO_FIELDS" :key="field" class="field">
          <span>{{ t(`recipe.nutrition.fields.${field}`) }}</span>
          <input
            v-model="form[field]"
            type="number"
            min="0"
            :step="field === 'calories_kcal' ? '1' : 'any'"
          />
        </label>
      </div>

      <div class="grid">
        <label v-for="code in NUTRIENT_CODES" :key="code" class="field">
          <span>{{ t(`recipe.nutrition.fields.${code}`) }}</span>
          <input v-model="form.micronutrients[code]" type="number" min="0" step="any" />
        </label>
      </div>

      <p class="hint">{{ t('recipe.nutrition.clearHint') }}</p>

      <div class="actions">
        <button class="button" type="submit" :disabled="saving || estimating">
          {{ saving ? t('recipeNew.saving') : t('recipe.nutrition.save') }}
        </button>
        <button class="button secondary" type="button" :disabled="estimating" @click="estimate">
          {{ estimating ? t('recipe.nutrition.estimating') : t('recipe.nutrition.estimate') }}
        </button>
        <button class="text-button" type="button" :disabled="saving" @click="cancelEdit">
          {{ t('recipeNew.cancel') }}
        </button>
      </div>
    </form>

    <template v-else>
      <p v-if="!nutrition" class="hint">{{ t('recipe.nutrition.empty') }}</p>
      <template v-else>
        <p class="basis">
          {{ t(`recipe.nutrition.basis.${nutrition.basis}`) }}
          <span class="source">· {{ t(`recipe.nutrition.source.${nutrition.source}`) }}</span>
        </p>
        <dl class="facts">
          <div v-for="item in macros" :key="item.key">
            <dt>{{ t(`recipe.nutrition.fields.${item.key}`) }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
          <div v-for="item in nutrition.micronutrients" :key="item.code">
            <dt>{{ t(`recipe.nutrition.fields.${item.code}`) }}</dt>
            <dd>{{ item.amount }}</dd>
          </div>
        </dl>
      </template>
      <button class="button secondary estimate" type="button" :disabled="estimating" @click="estimate">
        {{ estimating ? t('recipe.nutrition.estimating') : t('recipe.nutrition.estimate') }}
      </button>
    </template>
  </section>
</template>

<style scoped>
h2 {
  margin: 0;
  font-size: 1.125rem;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.hint,
.basis {
  margin: 0;
  color: var(--color-muted);
}

.source {
  color: var(--color-muted);
}

.facts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: 0.85rem 1.5rem;
  margin: 1rem 0 0;
}

.facts div {
  display: grid;
  gap: 0.1rem;
}

dt {
  color: var(--color-muted);
  font-size: 0.8125rem;
}

dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.form {
  display: grid;
  gap: 1.25rem;
  max-width: 40rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 1rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.25rem;
}

.estimate {
  margin-top: 1.25rem;
}

.text-button {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-muted);
  font: inherit;
  font-size: 0.875rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.text-button:hover {
  color: var(--color-text);
}

.error {
  margin-bottom: 0.85rem;
}
</style>
