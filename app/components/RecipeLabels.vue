<script setup lang="ts">
import type { Label, LabelCreate, RecipeLabelsUpdate } from '~/types'
import { errorDetail } from '~/utils/httpError'
import { labelText } from '~/utils/labels'

const props = defineProps<{ slug: string, labels: Label[] }>()
const emit = defineEmits<{ saved: [] }>()

const { t } = useI18n()
const editing = ref(false)
const loading = ref(false)
const saving = ref(false)
const creating = ref(false)
const catalog = ref<Label[] | null>(null)
const selected = ref<string[]>([])
const newName = ref('')
const errorKey = ref<string | null>(null)

function textFor(label: Label) {
  return labelText(label, (key) => t(key))
}

function toggle(id: string) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((item) => item !== id)
    : [...selected.value, id]
}

async function startEdit() {
  selected.value = props.labels.map((label) => label.id)
  newName.value = ''
  errorKey.value = null
  editing.value = true
  if (catalog.value) {
    return
  }
  loading.value = true
  try {
    catalog.value = await $fetch<Label[]>('/labels', { baseURL: '/api' })
  } catch {
    errorKey.value = 'recipe.labels.error.generic'
  } finally {
    loading.value = false
  }
}

function cancelEdit() {
  editing.value = false
  errorKey.value = null
}

async function createLabel() {
  const name = newName.value.trim()
  if (!name || creating.value) {
    return
  }
  creating.value = true
  errorKey.value = null
  try {
    const created = await $fetch<Label>('/labels', {
      baseURL: '/api',
      method: 'POST',
      body: { name } satisfies LabelCreate,
    })
    catalog.value = [...(catalog.value ?? []), created]
    if (!selected.value.includes(created.id)) {
      selected.value = [...selected.value, created.id]
    }
    newName.value = ''
  } catch (error) {
    errorKey.value = errorDetail(error) === 'label already exists'
      ? 'recipe.labels.error.duplicate'
      : 'recipe.labels.error.generic'
  } finally {
    creating.value = false
  }
}

async function save() {
  if (saving.value) {
    return
  }
  saving.value = true
  errorKey.value = null
  try {
    await $fetch(`/recipes/${encodeURIComponent(props.slug)}/labels`, {
      baseURL: '/api',
      method: 'PUT',
      body: { label_ids: selected.value } satisfies RecipeLabelsUpdate,
    })
    editing.value = false
    emit('saved')
  } catch {
    errorKey.value = 'recipe.labels.error.generic'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="labels">
    <div class="section-head">
      <h2>{{ t('recipe.labels.title') }}</h2>
      <button v-if="!editing" class="text-button" type="button" @click="startEdit">
        {{ t('recipe.labels.edit') }}
      </button>
    </div>

    <ul v-if="!editing && labels.length" class="chips">
      <li v-for="label in labels" :key="label.id">
        <LabelChip :label="label" />
      </li>
    </ul>
    <p v-else-if="!editing" class="hint">{{ t('recipe.labels.none') }}</p>

    <div v-else class="editor">
      <div v-if="!loading" class="choices" role="group" :aria-label="t('recipe.labels.title')">
        <button
          v-for="label in catalog"
          :key="label.id"
          type="button"
          class="choice"
          :class="{ on: selected.includes(label.id) }"
          :aria-pressed="selected.includes(label.id)"
          @click="toggle(label.id)"
        >
          {{ textFor(label) }}
        </button>
      </div>

      <form class="create" @submit.prevent="createLabel">
        <label class="field">
          <span>{{ t('recipe.labels.name') }}</span>
          <input v-model="newName" type="text" maxlength="100" :placeholder="t('recipe.labels.create')" />
        </label>
        <button class="button secondary" type="submit" :disabled="creating || !newName.trim()">
          {{ creating ? t('recipe.labels.adding') : t('recipe.labels.add') }}
        </button>
      </form>

      <p v-if="errorKey" class="error" role="alert">{{ t(errorKey) }}</p>

      <div class="actions">
        <button class="button" type="button" :disabled="saving || loading" @click="save">
          {{ saving ? t('recipe.labels.saving') : t('recipe.labels.save') }}
        </button>
        <button class="text-button" type="button" :disabled="saving" @click="cancelEdit">
          {{ t('recipeNew.cancel') }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.labels {
  margin-top: 1.25rem;
}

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

.hint {
  margin: 0;
  color: var(--color-muted);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.editor {
  display: grid;
  gap: 1.25rem;
  max-width: 36rem;
}

.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.choice {
  padding: 0.3rem 0.7rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: transparent;
  color: var(--color-muted);
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}

.choice.on {
  border-color: var(--color-text);
  background: var(--color-text);
  color: var(--color-on-accent);
}

.create {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.75rem;
  align-items: end;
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
  font-size: 0.875rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.text-button:hover {
  color: var(--color-text);
}

@media (max-width: 560px) {
  .create {
    grid-template-columns: 1fr;
  }
}
</style>
