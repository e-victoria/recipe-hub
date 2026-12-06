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
const renamingId = ref<string | null>(null)
const renameName = ref('')
const confirmingId = ref<string | null>(null)
const labelBusy = ref(false)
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
  renamingId.value = null
  confirmingId.value = null
  errorKey.value = null
}

function startRename(label: Label) {
  renamingId.value = label.id
  renameName.value = label.name ?? ''
  confirmingId.value = null
  errorKey.value = null
}

async function rename(label: Label) {
  const name = renameName.value.trim()
  if (!name || labelBusy.value) {
    return
  }
  labelBusy.value = true
  errorKey.value = null
  try {
    const updated = await $fetch<Label>(`/labels/${label.id}`, {
      baseURL: '/api',
      method: 'PUT',
      body: { name } satisfies LabelCreate,
    })
    catalog.value = (catalog.value ?? []).map((item) => (item.id === updated.id ? updated : item))
    renamingId.value = null
    emit('saved')
  } catch (error) {
    errorKey.value = errorDetail(error) === 'label already exists'
      ? 'recipe.labels.error.duplicate'
      : 'recipe.labels.error.generic'
  } finally {
    labelBusy.value = false
  }
}

async function removeLabel(label: Label) {
  if (labelBusy.value) {
    return
  }
  labelBusy.value = true
  errorKey.value = null
  try {
    await $fetch(`/labels/${label.id}`, { baseURL: '/api', method: 'DELETE' })
    catalog.value = (catalog.value ?? []).filter((item) => item.id !== label.id)
    selected.value = selected.value.filter((id) => id !== label.id)
    confirmingId.value = null
    renamingId.value = null
    emit('saved')
  } catch {
    errorKey.value = 'recipe.labels.error.generic'
  } finally {
    labelBusy.value = false
  }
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
      <ul v-if="!loading" class="manage">
        <li v-for="label in catalog" :key="label.id">
          <button
            type="button"
            class="choice"
            :class="{ on: selected.includes(label.id) }"
            :aria-pressed="selected.includes(label.id)"
            @click="toggle(label.id)"
          >
            {{ textFor(label) }}
          </button>
          <div v-if="!label.builtin" class="label-actions">
            <form v-if="renamingId === label.id" class="rename" @submit.prevent="rename(label)">
              <label class="field">
                <span class="visually-hidden">{{ t('recipe.labels.name') }}</span>
                <input v-model="renameName" type="text" maxlength="100" required />
              </label>
              <button class="text-button" type="submit" :disabled="labelBusy || !renameName.trim()">
                {{ labelBusy ? t('recipe.labels.renaming') : t('recipe.labels.rename') }}
              </button>
              <button class="text-button" type="button" :disabled="labelBusy" @click="renamingId = null">
                {{ t('recipeNew.cancel') }}
              </button>
            </form>
            <template v-else-if="confirmingId === label.id">
              <p class="hint">{{ t('recipe.labels.deleteHint') }}</p>
              <button class="text-button danger" type="button" :disabled="labelBusy" @click="removeLabel(label)">
                {{ t('recipe.labels.deleteConfirm') }}
              </button>
              <button class="text-button" type="button" :disabled="labelBusy" @click="confirmingId = null">
                {{ t('recipeNew.cancel') }}
              </button>
            </template>
            <template v-else>
              <button class="text-button" type="button" @click="startRename(label)">
                {{ t('recipe.labels.rename') }}
              </button>
              <button class="text-button danger" type="button" @click="confirmingId = label.id">
                {{ t('recipe.labels.delete') }}
              </button>
            </template>
          </div>
        </li>
      </ul>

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

.manage {
  display: grid;
  gap: 0.85rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.label-actions,
.rename {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.4rem;
}

.rename .field {
  flex: 1;
  min-width: 10rem;
}

.text-button.danger {
  color: var(--color-danger);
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
