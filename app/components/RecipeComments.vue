<script setup lang="ts">
import type { CommentCreate, RecipeComment } from '~/types'

const props = defineProps<{ slug: string }>()

const { t, locale } = useI18n()
const body = ref('')
const adding = ref(false)
const deletingId = ref<string | null>(null)
const errorKey = ref<string | null>(null)

const { data, error, status, refresh } = await useFetch<RecipeComment[]>(
  () => `/recipes/${encodeURIComponent(props.slug)}/comments`,
  { baseURL: '/api' },
)

const notes = computed(() =>
  [...(data.value ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)),
)

function when(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  return new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

async function add() {
  const text = body.value.trim()
  if (!text || adding.value) {
    return
  }
  adding.value = true
  errorKey.value = null
  try {
    await $fetch(`/recipes/${encodeURIComponent(props.slug)}/comments`, {
      baseURL: '/api',
      method: 'POST',
      body: { body: text } satisfies CommentCreate,
    })
    body.value = ''
    await refresh()
  } catch {
    errorKey.value = 'recipe.comments.error'
  } finally {
    adding.value = false
  }
}

async function remove(id: string) {
  if (deletingId.value) {
    return
  }
  deletingId.value = id
  errorKey.value = null
  try {
    await $fetch(`/recipes/${encodeURIComponent(props.slug)}/comments/${id}`, {
      baseURL: '/api',
      method: 'DELETE',
    })
    await refresh()
  } catch {
    errorKey.value = 'recipe.comments.error'
  } finally {
    deletingId.value = null
  }
}
</script>

<template>
  <section class="notes">
    <h2>{{ t('recipe.comments.title') }}</h2>

    <div v-if="error" class="state" role="alert">
      <p class="state-hint">{{ t('recipe.comments.error') }}</p>
      <button class="button secondary" type="button" :disabled="status === 'pending'" @click="refresh()">
        {{ t('recipes.error.retry') }}
      </button>
    </div>

    <p v-else-if="!notes.length" class="hint">{{ t('recipe.comments.empty') }}</p>

    <ul v-else class="list">
      <li v-for="note in notes" :key="note.id">
        <p class="body">{{ note.body }}</p>
        <div class="meta">
          <time :datetime="note.created_at">{{ when(note.created_at) }}</time>
          <button class="text-button" type="button" :disabled="deletingId === note.id" @click="remove(note.id)">
            {{ t('recipe.comments.delete') }}
          </button>
        </div>
      </li>
    </ul>

    <form class="add" @submit.prevent="add">
      <label class="field">
        <span class="visually-hidden">{{ t('recipe.comments.add') }}</span>
        <textarea v-model="body" rows="3" maxlength="2000" :placeholder="t('recipe.comments.placeholder')" />
      </label>
      <p v-if="errorKey" class="error" role="alert">{{ t(errorKey) }}</p>
      <button class="button secondary" type="submit" :disabled="adding || !body.trim()">
        {{ adding ? t('recipe.comments.adding') : t('recipe.comments.add') }}
      </button>
    </form>
  </section>
</template>

<style scoped>
h2 {
  margin: 0 0 1rem;
  font-size: 1.125rem;
}

.hint {
  margin: 0;
  color: var(--color-muted);
}

.list {
  display: grid;
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.list li {
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
}

.body {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.75rem 1.25rem;
  margin-top: 0.4rem;
  color: var(--color-muted);
  font-size: 0.8125rem;
}

.add {
  display: grid;
  gap: 0.85rem;
  max-width: 36rem;
  margin-top: 1.5rem;
}

.text-button {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-danger);
  font: inherit;
  font-size: 0.8125rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.text-button:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
