<script setup lang="ts">
import type { Label, RecipeSummary } from '~/types'
import { labelText } from '~/utils/labels'

const { t, locale } = useI18n()
const localePath = useLocalePath()
useHead({ title: () => `${t('recipes.title')} · ${t('app.name')}` })

const pageSize = 100
const labelFilter = ref('')
const more = ref<RecipeSummary[]>([])
const lastPageCount = ref(0)
const loadingMore = ref(false)
const moreError = ref(false)

const { data: labels } = await useFetch<Label[]>('/labels', { baseURL: '/api' })
const { data: recipes, error, status, refresh } = await useFetch<RecipeSummary[]>('/recipes', {
  baseURL: '/api',
  query: computed(() => ({
    locale: locale.value,
    limit: pageSize,
    ...(labelFilter.value ? { label: labelFilter.value } : {}),
  })),
})

watch([labelFilter, locale], () => {
  more.value = []
  lastPageCount.value = 0
  moreError.value = false
})

const visibleRecipes = computed(() => [...(recipes.value ?? []), ...more.value])
const canLoadMore = computed(() => {
  const last = more.value.length ? lastPageCount.value : (recipes.value?.length ?? 0)
  return last === pageSize
})

async function loadMore() {
  if (loadingMore.value || !canLoadMore.value) {
    return
  }
  loadingMore.value = true
  moreError.value = false
  try {
    const page = await $fetch<RecipeSummary[]>('/recipes', {
      baseURL: '/api',
      query: {
        locale: locale.value,
        limit: pageSize,
        offset: visibleRecipes.value.length,
        ...(labelFilter.value ? { label: labelFilter.value } : {}),
      },
    })
    more.value = [...more.value, ...page]
    lastPageCount.value = page.length
  } catch {
    moreError.value = true
  } finally {
    loadingMore.value = false
  }
}

function textFor(label: Label) {
  return labelText(label, (key) => t(key))
}
</script>

<template>
  <section class="recipes">
    <header class="recipes-header">
      <h1 class="page-title">{{ t('recipes.title') }}</h1>
      <NuxtLink class="button" :to="localePath('/recipes/new')">{{ t('recipes.add') }}</NuxtLink>
    </header>

    <div v-if="labels?.length" class="filters" role="group" :aria-label="t('recipes.filters.label')">
      <button type="button" class="filter" :class="{ active: !labelFilter }" :aria-pressed="!labelFilter" @click="labelFilter = ''">
        {{ t('recipes.filters.all') }}
      </button>
      <button
        v-for="label in labels"
        :key="label.id"
        type="button"
        class="filter"
        :class="{ active: labelFilter === label.id }"
        :aria-pressed="labelFilter === label.id"
        @click="labelFilter = label.id"
      >
        {{ textFor(label) }}
      </button>
    </div>

    <div v-if="error" class="state" role="alert">
      <p class="state-title">{{ t('recipes.error.title') }}</p>
      <p class="state-hint">{{ t('recipes.error.hint') }}</p>
      <button class="button secondary" type="button" :disabled="status === 'pending'" @click="refresh()">
        {{ t('recipes.error.retry') }}
      </button>
    </div>

    <template v-else-if="visibleRecipes.length">
      <ul class="list">
        <!-- The first row is likely on screen at once, so it loads without waiting. -->
        <li v-for="(recipe, index) in visibleRecipes" :key="recipe.id">
          <RecipeCard :recipe="recipe" :eager="index < 3" />
        </li>
      </ul>
      <p v-if="moreError" class="error" role="alert">{{ t('recipes.error.hint') }}</p>
      <button
        v-if="canLoadMore"
        class="button secondary more"
        type="button"
        :disabled="loadingMore"
        @click="loadMore"
      >
        {{ loadingMore ? t('recipes.loadingMore') : t('recipes.loadMore') }}
      </button>
    </template>

    <div v-else-if="labelFilter" class="state">
      <p class="state-title">{{ t('recipes.filterEmpty.title') }}</p>
      <p class="state-hint">{{ t('recipes.filterEmpty.hint') }}</p>
    </div>

    <div v-else class="state">
      <p class="state-title">{{ t('recipes.empty.title') }}</p>
      <p class="state-hint">{{ t('recipes.empty.hint') }}</p>
    </div>
  </section>
</template>

<style scoped>
.recipes {
  padding: 2.5rem 0 4rem;
}

.recipes-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-bottom: 2rem;
}

.filter {
  padding: 0.3rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: transparent;
  color: var(--color-muted);
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}

.filter.active {
  border-color: var(--color-text);
  background: var(--color-text);
  color: var(--color-on-accent);
}

.list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 2.25rem 1.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.more {
  margin-top: 2rem;
}
</style>
