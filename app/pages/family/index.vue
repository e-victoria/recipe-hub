<script setup lang="ts">
import type { FamilyMember, FamilyMemberWrite } from '~/types'
import { buildFamilyWrite, emptyFamilyForm, memberToForm } from '~/utils/familyForm'
import { statusCodeOf } from '~/utils/httpError'

const { t } = useI18n()
useHead({ title: () => `${t('family.title')} · ${t('app.name')}` })

const { data: members, error, status, refresh } = await useFetch<FamilyMember[]>('/family', {
  baseURL: '/api',
})

const form = reactive(emptyFamilyForm())
const editingId = ref<string | null>(null)
const confirmingId = ref<string | null>(null)
const saving = ref(false)
const deleting = ref(false)
const errorKey = ref<string | null>(null)
const nameInput = useTemplateRef<HTMLInputElement>('nameInput')

function resetForm() {
  Object.assign(form, emptyFamilyForm())
  editingId.value = null
  errorKey.value = null
}

async function startEdit(member: FamilyMember) {
  Object.assign(form, memberToForm(member))
  editingId.value = member.id
  confirmingId.value = null
  errorKey.value = null
  await nextTick()
  nameInput.value?.focus()
}

async function save() {
  const body = buildFamilyWrite(form)
  if (!body) {
    errorKey.value = 'family.error.invalid'
    return
  }
  saving.value = true
  errorKey.value = null
  try {
    if (editingId.value) {
      await $fetch(`/family/${editingId.value}`, {
        baseURL: '/api',
        method: 'PUT',
        body: body satisfies FamilyMemberWrite,
      })
    } else {
      await $fetch('/family', {
        baseURL: '/api',
        method: 'POST',
        body: body satisfies FamilyMemberWrite,
      })
    }
    resetForm()
    await refresh()
  } catch (error) {
    errorKey.value = statusCodeOf(error) === 422 ? 'family.error.invalid' : 'family.error.generic'
  } finally {
    saving.value = false
  }
}

async function remove(id: string) {
  deleting.value = true
  errorKey.value = null
  try {
    await $fetch(`/family/${id}`, { baseURL: '/api', method: 'DELETE' })
    if (editingId.value === id) {
      resetForm()
    }
    confirmingId.value = null
    await refresh()
  } catch {
    errorKey.value = 'family.error.delete'
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <section class="family">
    <h1 class="page-title">{{ t('family.title') }}</h1>

    <div v-if="error" class="state" role="alert">
      <p class="state-title">{{ t('family.error.load') }}</p>
      <p class="state-hint">{{ t('recipes.error.hint') }}</p>
      <button class="button secondary" type="button" :disabled="status === 'pending'" @click="refresh()">
        {{ t('recipes.error.retry') }}
      </button>
    </div>

    <template v-else>
      <form class="form" @submit.prevent="save">
        <h2>{{ editingId ? t('family.editTitle', { name: form.name }) : t('family.add') }}</h2>
        <label class="field">
          <span>{{ t('family.fields.name') }}</span>
          <input ref="nameInput" v-model="form.name" type="text" required maxlength="100" />
        </label>
        <label class="field">
          <span>{{ t('family.fields.preferences') }}</span>
          <textarea v-model="form.preferences" rows="3" maxlength="2000" />
        </label>
        <label class="field">
          <span>{{ t('family.fields.dailyCalories') }}</span>
          <input v-model="form.dailyCalories" type="number" min="0" max="20000" step="1" />
        </label>
        <label class="field">
          <span>{{ t('family.fields.health') }}</span>
          <textarea v-model="form.healthConditions" rows="3" maxlength="2000" />
        </label>
        <p v-if="errorKey && !confirmingId" class="error" role="alert">{{ t(errorKey) }}</p>
        <div class="actions">
          <button class="button" type="submit" :disabled="saving">
            {{ saving ? t('recipeNew.saving') : t('family.save') }}
          </button>
          <button v-if="editingId" class="text-button" type="button" :disabled="saving" @click="resetForm">
            {{ t('recipeNew.cancel') }}
          </button>
        </div>
      </form>

      <div v-if="!members?.length" class="state">
        <p class="state-title">{{ t('family.empty.title') }}</p>
        <p class="state-hint">{{ t('family.empty.hint') }}</p>
      </div>

      <ul v-else class="people">
        <li v-for="member in members" :key="member.id" class="person">
          <h2>{{ member.name }}</h2>
          <p v-if="member.preferences" class="detail">{{ member.preferences }}</p>
          <p v-if="member.daily_calories != null" class="detail">
            {{ t('family.calories', { value: member.daily_calories }) }}
          </p>
          <p v-if="member.health_conditions" class="detail">{{ member.health_conditions }}</p>

          <div v-if="confirmingId === member.id" class="confirm" role="alert">
            <p>{{ t('family.deleteHint', { name: member.name }) }}</p>
            <p v-if="errorKey" class="error">{{ t(errorKey) }}</p>
            <div class="actions">
              <button class="button danger" type="button" :disabled="deleting" @click="remove(member.id)">
                {{ deleting ? t('family.deleting') : t('family.deleteConfirm') }}
              </button>
              <button class="button secondary" type="button" :disabled="deleting" @click="confirmingId = null">
                {{ t('recipeNew.cancel') }}
              </button>
            </div>
          </div>
          <div v-else class="person-actions">
            <button class="text-button" type="button" @click="startEdit(member)">{{ t('family.edit') }}</button>
            <button class="text-button danger" type="button" @click="confirmingId = member.id">
              {{ t('family.delete') }}
            </button>
          </div>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.family {
  max-width: 36rem;
  padding: 2.5rem 0 4rem;
}

.form {
  display: grid;
  gap: 1.25rem;
  margin-top: 2rem;
}

.form h2,
.person h2 {
  margin: 0;
  font-size: 1.125rem;
}

.actions,
.person-actions {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.people {
  margin: 2.5rem 0 0;
  padding: 0;
  list-style: none;
}

.person {
  padding: 1.1rem 0;
  border-top: 1px solid var(--color-border);
}

.detail {
  margin: 0.3rem 0 0;
  color: var(--color-muted);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.confirm {
  margin-top: 0.85rem;
  padding: 0.9rem 1rem;
  border: 1px solid var(--color-danger);
  border-radius: var(--radius);
}

.confirm p {
  margin: 0 0 0.85rem;
}

.button.danger {
  border-color: var(--color-danger);
  background: var(--color-danger);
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

.text-button.danger,
.text-button.danger:hover {
  color: var(--color-danger);
}
</style>
