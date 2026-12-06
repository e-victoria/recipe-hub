<script setup lang="ts">
import type { Locale, Recipe, RecipeDraft, RecipeImportRequest, RecipeInventRequest } from '~/types'
import { recipeAssistantErrorKey, statusCodeOf } from '~/utils/httpError'
import { needsNutritionFill } from '~/utils/nutritionForm'
import { draftToForm } from '~/utils/recipeDraft'
import { splitLines } from '~/utils/recipeForm'

const { t, locale, locales } = useI18n()
const localePath = useLocalePath()
useHead({ title: () => `${t('recipeNew.title')} · ${t('app.name')}` })

const form = reactive<RecipeFormValues>({
  locale: locale.value,
  title: '',
  description: '',
  servings: null,
  prepMinutes: null,
  cookMinutes: null,
  ingredients: '',
  steps: '',
})
const submitting = ref(false)
const errorKey = ref<string | null>(null)
const files = ref<File[]>([])
const uploading = ref<number | null>(null)
const mediaApi = useMediaApi()
const { fillMissingNutrition } = useNutritionFill()
const estimatingNutrition = ref(false)

const mode = ref<'write' | 'paste' | 'ask'>('write')
const pasteText = ref('')
const pasteUrl = ref('')
const askText = ref('')
const assistantBusy = ref(false)
const assistantErrorKey = ref<string | null>(null)
const titleInput = useTemplateRef<HTMLInputElement>('titleInput')

const localeOptions = computed(() =>
  locales.value.map((item) => ({ code: item.code as Locale, name: item.name ?? item.code })),
)

watch(mode, () => {
  assistantErrorKey.value = null
})

async function applyDraft(draft: RecipeDraft) {
  Object.assign(form, draftToForm(draft))
  mode.value = 'write'
  assistantErrorKey.value = null
  await nextTick()
  titleInput.value?.focus()
}

async function importRecipe() {
  const text = pasteText.value.trim()
  const url = pasteUrl.value.trim()
  if ((text.length === 0) === (url.length === 0)) {
    assistantErrorKey.value = 'assistant.error.invalid'
    return
  }
  assistantBusy.value = true
  assistantErrorKey.value = null
  try {
    const body: RecipeImportRequest = text
      ? { locale: form.locale, text }
      : { locale: form.locale, url }
    const draft = await $fetch<RecipeDraft>('/assistant/import', {
      baseURL: '/api',
      method: 'POST',
      body,
    })
    pasteText.value = ''
    pasteUrl.value = ''
    await applyDraft(draft)
  } catch (error) {
    assistantErrorKey.value = recipeAssistantErrorKey(statusCodeOf(error))
  } finally {
    assistantBusy.value = false
  }
}

async function askRecipe() {
  const request = askText.value.trim()
  if (!request) {
    assistantErrorKey.value = 'assistant.error.invalid'
    return
  }
  assistantBusy.value = true
  assistantErrorKey.value = null
  try {
    const draft = await $fetch<RecipeDraft>('/assistant/recipes', {
      baseURL: '/api',
      method: 'POST',
      body: { locale: form.locale, request } satisfies RecipeInventRequest,
    })
    askText.value = ''
    await applyDraft(draft)
  } catch (error) {
    assistantErrorKey.value = recipeAssistantErrorKey(statusCodeOf(error))
  } finally {
    assistantBusy.value = false
  }
}

async function submit() {
  submitting.value = true
  errorKey.value = null
  try {
    const recipe = await $fetch<Recipe>('/recipes', {
      baseURL: '/api',
      method: 'POST',
      body: buildRecipePayload(form),
    })
    const failed = await uploadMedia(files.value, mediaApi(recipe.slug), (current) => {
      uploading.value = current
    })
    const lines = splitLines(form.ingredients)
    estimatingNutrition.value = needsNutritionFill(lines, null)
    const nutritionOk = await fillMissingNutrition(recipe.slug, form.locale, lines, null)
    // The recipe exists by now, so saving again would duplicate it: show it with a notice instead.
    const query: Record<string, string> = {}
    if (failed.length) {
      query.mediaFailed = '1'
    }
    if (!nutritionOk) {
      query.nutritionFailed = '1'
    }
    await navigateTo(Object.keys(query).length
      ? localePath({ path: `/recipes/${recipe.slug}`, query })
      : localePath('/recipes'))
  } catch (error) {
    errorKey.value = (error as { statusCode?: number }).statusCode === 422
      ? 'recipeNew.error.invalid'
      : 'recipeNew.error.generic'
  } finally {
    submitting.value = false
    uploading.value = null
    estimatingNutrition.value = false
  }
}
</script>

<template>
  <section class="recipe-new">
    <NuxtLink class="back" :to="localePath('/recipes')">← {{ t('recipeNew.back') }}</NuxtLink>
    <h1 class="page-title">{{ t('recipeNew.title') }}</h1>

    <label class="field">
      <span>{{ t('recipeNew.fields.language') }}</span>
      <select v-model="form.locale">
        <option v-for="option in localeOptions" :key="option.code" :value="option.code">
          {{ option.name }}
        </option>
      </select>
      <small>{{ t('recipeNew.hints.language') }}</small>
    </label>

    <div class="modes" role="tablist" :aria-label="t('recipeNew.modes.label')">
      <button type="button" role="tab" :aria-selected="mode === 'write'" :class="{ active: mode === 'write' }" @click="mode = 'write'">
        {{ t('recipeNew.modes.write') }}
      </button>
      <button type="button" role="tab" :aria-selected="mode === 'paste'" :class="{ active: mode === 'paste' }" @click="mode = 'paste'">
        {{ t('recipeNew.modes.paste') }}
      </button>
      <button type="button" role="tab" :aria-selected="mode === 'ask'" :class="{ active: mode === 'ask' }" @click="mode = 'ask'">
        {{ t('recipeNew.modes.ask') }}
      </button>
    </div>

    <div v-if="mode === 'paste'" class="assist">
      <label class="field">
        <span>{{ t('recipeNew.paste.text') }}</span>
        <textarea v-model="pasteText" rows="8" maxlength="20000" :disabled="assistantBusy" />
        <small>{{ t('recipeNew.paste.textHint') }}</small>
      </label>
      <label class="field">
        <span>{{ t('recipeNew.paste.url') }}</span>
        <input v-model="pasteUrl" type="url" maxlength="2000" :disabled="assistantBusy" />
        <small>{{ t('recipeNew.paste.urlHint') }}</small>
      </label>
      <p v-if="assistantErrorKey" class="error" role="alert">{{ t(assistantErrorKey) }}</p>
      <button class="button secondary" type="button" :disabled="assistantBusy" @click="importRecipe">
        {{ assistantBusy ? t('recipeNew.paste.working') : t('recipeNew.paste.submit') }}
      </button>
    </div>

    <div v-else-if="mode === 'ask'" class="assist">
      <label class="field">
        <span>{{ t('recipeNew.ask.request') }}</span>
        <textarea
          v-model="askText"
          rows="4"
          maxlength="500"
          :placeholder="t('recipeNew.ask.placeholder')"
          :disabled="assistantBusy"
        />
      </label>
      <p v-if="assistantErrorKey" class="error" role="alert">{{ t(assistantErrorKey) }}</p>
      <button class="button secondary" type="button" :disabled="assistantBusy" @click="askRecipe">
        {{ assistantBusy ? t('recipeNew.ask.working') : t('recipeNew.ask.submit') }}
      </button>
    </div>

    <form class="form" @submit.prevent="submit">
      <label class="field">
        <span>{{ t('recipeNew.fields.title') }}</span>
        <input ref="titleInput" v-model="form.title" type="text" required maxlength="300" />
      </label>

      <label class="field">
        <span>{{ t('recipeNew.fields.description') }}</span>
        <textarea v-model="form.description" rows="3" />
      </label>

      <div class="row">
        <label class="field">
          <span>{{ t('recipeNew.fields.servings') }}</span>
          <input v-model.number="form.servings" type="number" min="1" step="1" />
        </label>
        <label class="field">
          <span>{{ t('recipeNew.fields.prepMinutes') }}</span>
          <input v-model.number="form.prepMinutes" type="number" min="0" step="1" />
        </label>
        <label class="field">
          <span>{{ t('recipeNew.fields.cookMinutes') }}</span>
          <input v-model.number="form.cookMinutes" type="number" min="0" step="1" />
        </label>
      </div>

      <label class="field">
        <span>{{ t('recipeNew.fields.ingredients') }}</span>
        <textarea v-model="form.ingredients" rows="6" />
        <small>{{ t('recipeNew.hints.onePerLine') }}</small>
      </label>

      <label class="field">
        <span>{{ t('recipeNew.fields.steps') }}</span>
        <textarea v-model="form.steps" rows="8" />
        <small>{{ t('recipeNew.hints.onePerLine') }}</small>
      </label>

      <MediaPicker v-model="files" :disabled="submitting" cover-hint />

      <p v-if="errorKey" class="error" role="alert">{{ t(errorKey) }}</p>

      <div class="actions">
        <button class="button" type="submit" :disabled="submitting || assistantBusy">
          <template v-if="uploading">
            {{ t('media.uploading', { current: uploading, total: files.length }) }}
          </template>
          <template v-else>
            {{ estimatingNutrition ? t('recipe.nutrition.estimating') : submitting ? t('recipeNew.saving') : t('recipeNew.save') }}
          </template>
        </button>
        <NuxtLink class="cancel" :to="localePath('/recipes')">{{ t('recipeNew.cancel') }}</NuxtLink>
      </div>
    </form>
  </section>
</template>

<style scoped>
.recipe-new {
  display: grid;
  gap: 1.5rem;
  max-width: 36rem;
  padding: 2rem 0 4rem;
}

.page-title {
  margin: 0;
}

.modes {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.modes button {
  padding: 0.4rem 0.9rem;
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

.assist {
  display: grid;
  gap: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--color-border);
}

.form {
  display: grid;
  gap: 1.5rem;
}

.row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: 1rem;
}

.actions {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.cancel {
  color: var(--color-muted);
  text-decoration: none;
}

.cancel:hover {
  color: var(--color-text);
}
</style>
