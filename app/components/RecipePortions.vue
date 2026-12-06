<script setup lang="ts">
import type { ServingsChange } from '~/types'
import { errorDetail } from '~/utils/httpError'
import { parseOptionalInt } from '~/utils/numbers'

const props = defineProps<{ slug: string, servings: number | null }>()
const emit = defineEmits<{ saved: [] }>()

const { t } = useI18n()
const input = ref(props.servings == null ? '' : String(props.servings))
const busy = ref(false)
const errorKey = ref<string | null>(null)

watch(() => props.servings, (value) => {
  input.value = value == null ? '' : String(value)
})

const nextServings = computed(() => {
  const value = parseOptionalInt(input.value)
  return value == null || value < 1 ? null : value
})
const unchanged = computed(() => nextServings.value === props.servings)

async function scale() {
  if (props.servings == null || nextServings.value == null || unchanged.value || busy.value) {
    return
  }
  busy.value = true
  errorKey.value = null
  try {
    await $fetch(`/recipes/${encodeURIComponent(props.slug)}/servings`, {
      baseURL: '/api',
      method: 'POST',
      body: { servings: nextServings.value } satisfies ServingsChange,
    })
    emit('saved')
  } catch (error) {
    errorKey.value = errorDetail(error) === 'servings unknown'
      ? 'recipe.portions.unknown'
      : 'recipe.portions.error'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="portions">
    <h2>{{ t('recipe.portions.title') }}</h2>
    <p v-if="servings == null" class="hint">{{ t('recipe.portions.unknown') }}</p>
    <form v-else class="scale" @submit.prevent="scale">
      <p class="current">{{ t('recipe.portions.current', { value: servings }) }}</p>
      <label class="field">
        <span>{{ t('recipe.portions.new') }}</span>
        <input v-model="input" type="number" min="1" step="1" required />
      </label>
      <p v-if="errorKey === 'recipe.portions.unknown'" class="hint" role="alert">{{ t(errorKey) }}</p>
      <p v-else-if="errorKey" class="error" role="alert">{{ t(errorKey) }}</p>
      <button class="button secondary" type="submit" :disabled="busy || nextServings == null || unchanged">
        {{ busy ? t('recipe.portions.scaling') : t('recipe.portions.scale') }}
      </button>
    </form>
  </section>
</template>

<style scoped>
h2 {
  margin: 0 0 1rem;
  font-size: 1.125rem;
}

.hint,
.current {
  margin: 0 0 0.85rem;
  color: var(--color-muted);
}

.scale {
  display: grid;
  gap: 0.85rem;
  max-width: 16rem;
}
</style>
