<script setup lang="ts">
import type { RecipeDetail } from '~/types'
import { buildRecipeUpdate, recipeToForm, type RecipeFormValues } from '~/utils/recipeForm'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

const slug = encodeURIComponent(String(route.params.slug))
const { data: recipe, error, status, refresh } = await useFetch<RecipeDetail>(`/recipes/${slug}`, {
  baseURL: '/api',
  query: { locale },
})

// Set after the new recipe form could not upload everything; gone once a later upload works.
const mediaFailed = ref(Boolean(route.query.mediaFailed))

const notFound = computed(() => error.value?.statusCode === 404)
if (notFound.value) {
  setResponseStatus(useRequestEvent(), 404)
}

useHead({ title: () => `${recipe.value?.title ?? t('recipes.title')} · ${t('app.name')}` })

const cover = computed(() => recipe.value?.images[0])
const moreImages = computed(() => recipe.value?.images.slice(1) ?? [])
const meta = computed(() => (recipe.value ? recipeMeta(recipe.value) : []))

const editingIngredients = ref(false)
const editingRecipe = ref(false)
const confirmingDelete = ref(false)
const saving = ref(false)
const deleting = ref(false)
const errorKey = ref<string | null>(null)
const form = reactive<RecipeFormValues>({
  locale: 'en',
  title: '',
  description: '',
  servings: null,
  prepMinutes: null,
  cookMinutes: null,
  ingredients: '',
  steps: '',
})

function startEdit() {
  if (!recipe.value) {
    return
  }
  Object.assign(form, recipeToForm(recipe.value))
  editingIngredients.value = false
  confirmingDelete.value = false
  errorKey.value = null
  editingRecipe.value = true
}

function cancelEdit() {
  editingRecipe.value = false
  errorKey.value = null
}

async function saveRecipe() {
  if (!recipe.value) {
    return
  }
  saving.value = true
  errorKey.value = null
  try {
    await $fetch(`/recipes/${recipe.value.slug}`, {
      baseURL: '/api',
      method: 'PUT',
      body: buildRecipeUpdate(form),
    })
    await refresh()
    editingRecipe.value = false
  } catch (error) {
    errorKey.value = (error as { statusCode?: number }).statusCode === 422
      ? 'recipeNew.error.invalid'
      : 'recipeNew.error.generic'
  } finally {
    saving.value = false
  }
}

async function deleteRecipe() {
  if (!recipe.value) {
    return
  }
  deleting.value = true
  errorKey.value = null
  try {
    await $fetch(`/recipes/${recipe.value.slug}`, { baseURL: '/api', method: 'DELETE' })
    await navigateTo(localePath('/recipes'))
  } catch {
    errorKey.value = 'recipe.deleteError'
    deleting.value = false
  }
}

async function onIngredientsSaved() {
  await refresh()
  editingIngredients.value = false
}

function onUploaded() {
  mediaFailed.value = false
  refresh()
}
</script>

<template>
  <section class="recipe-page">
    <NuxtLink class="back" :to="localePath('/recipes')">← {{ t('recipe.back') }}</NuxtLink>

    <p v-if="recipe && mediaFailed" class="notice" role="alert">{{ t('recipe.mediaFailed') }}</p>

    <div v-if="notFound" class="state">
      <h1 class="state-title">{{ t('recipe.notFound.title') }}</h1>
      <p class="state-hint">{{ t('recipe.notFound.hint') }}</p>
    </div>

    <div v-else-if="error || !recipe" class="state" role="alert">
      <h1 class="state-title">{{ t('recipe.error.title') }}</h1>
      <p class="state-hint">{{ t('recipes.error.hint') }}</p>
      <button class="button secondary" type="button" :disabled="status === 'pending'" @click="refresh()">
        {{ t('recipes.error.retry') }}
      </button>
    </div>

    <!-- A recipe may only exist in another language, so it declares its own. -->
    <template v-else>
      <div class="toolbar">
        <button v-if="!editingRecipe" class="edit" type="button" @click="startEdit">
          {{ t('recipe.edit') }}
        </button>
        <button
          v-if="!confirmingDelete"
          class="edit danger"
          type="button"
          :disabled="deleting"
          @click="confirmingDelete = true"
        >
          {{ t('recipe.delete') }}
        </button>
      </div>

      <div v-if="confirmingDelete" class="confirm" role="alert">
        <p>{{ t('recipe.deleteHint') }}</p>
        <div class="actions">
          <button class="button danger" type="button" :disabled="deleting" @click="deleteRecipe">
            {{ deleting ? t('recipe.deleting') : t('recipe.deleteConfirm') }}
          </button>
          <button class="button secondary" type="button" :disabled="deleting" @click="confirmingDelete = false">
            {{ t('recipeNew.cancel') }}
          </button>
        </div>
      </div>

      <p v-if="errorKey && !editingRecipe" class="error" role="alert">{{ t(errorKey) }}</p>

      <form v-if="editingRecipe" class="form" :lang="recipe.locale" @submit.prevent="saveRecipe">
        <label class="field">
          <span>{{ t('recipeNew.fields.title') }}</span>
          <input v-model="form.title" type="text" required maxlength="300" />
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

        <p v-if="errorKey" class="error" role="alert">{{ t(errorKey) }}</p>

        <div class="actions">
          <button class="button" type="submit" :disabled="saving">
            {{ saving ? t('recipeNew.saving') : t('recipeNew.save') }}
          </button>
          <button class="cancel" type="button" :disabled="saving" @click="cancelEdit">
            {{ t('recipeNew.cancel') }}
          </button>
        </div>
      </form>

      <article v-else :lang="recipe.locale">
        <h1 class="page-title">{{ recipe.title }}</h1>
        <p v-if="recipe.description" class="description">{{ recipe.description }}</p>
        <ul v-if="meta.length" class="meta">
          <li v-for="item in meta" :key="item.key">
            {{ t(item.key, { value: item.value }) }}
          </li>
        </ul>

        <RecipeLabels :slug="recipe.slug" :labels="recipe.labels" @saved="refresh()" />
        <RecipePortions :slug="recipe.slug" :servings="recipe.servings" @saved="refresh()" />

        <img
          v-if="cover"
          class="cover"
          :src="cover.url"
          :alt="t('recipe.imageAlt', { title: recipe.title, number: 1 })"
          :width="cover.width ?? undefined"
          :height="cover.height ?? undefined"
          fetchpriority="high"
          decoding="async"
        />

        <div class="body">
          <section class="ingredients" :class="{ editing: editingIngredients }">
            <div class="section-head">
              <h2>{{ t('recipe.ingredients') }}</h2>
              <button
                v-if="!editingIngredients"
                class="edit"
                type="button"
                :aria-label="`${t('ingredients.edit')}: ${t('recipe.ingredients')}`"
                @click="editingIngredients = true"
              >
                {{ t('ingredients.edit') }}
              </button>
            </div>
            <!-- The editor's own text is in the app's language, not the recipe's. -->
            <IngredientEditor
              v-if="editingIngredients"
              :lang="locale"
              :slug="recipe.slug"
              :recipe-locale="recipe.locale"
              :title="recipe.title"
              :servings="recipe.servings"
              :ingredients="recipe.ingredients"
              :steps="recipe.steps"
              @saved="onIngredientsSaved"
              @cancel="editingIngredients = false"
            />
            <ul v-else-if="recipe.ingredients.length">
              <li v-for="(ingredient, index) in recipe.ingredients" :key="index">{{ ingredient }}</li>
            </ul>
            <p v-else class="empty" :lang="locale">{{ t('ingredients.empty') }}</p>
          </section>

          <section v-if="recipe.steps.length" class="steps">
            <h2>{{ t('recipe.steps') }}</h2>
            <ol>
              <li v-for="(step, index) in recipe.steps" :key="index">{{ step }}</li>
            </ol>
          </section>
        </div>

        <RecipeNutrition
          :slug="recipe.slug"
          :locale="recipe.locale"
          :title="recipe.title"
          :servings="recipe.servings"
          :ingredients="recipe.ingredients"
          :nutrition="recipe.nutrition"
          @saved="refresh()"
        />

        <section v-if="moreImages.length">
          <h2>{{ t('recipe.photos') }}</h2>
          <ul class="gallery">
            <li v-for="(image, index) in moreImages" :key="image.id">
              <img
                :src="image.url"
                :alt="t('recipe.imageAlt', { title: recipe.title, number: index + 2 })"
                :width="image.width ?? undefined"
                :height="image.height ?? undefined"
                loading="lazy"
                decoding="async"
              />
            </li>
          </ul>
        </section>

        <section v-if="recipe.videos.length">
          <h2>{{ t('recipe.videos') }}</h2>
          <div class="videos">
            <video v-for="video in recipe.videos" :key="video.id" controls playsinline preload="metadata">
              <source :src="video.url" :type="video.content_type" />
            </video>
          </div>
        </section>

        <RecipeComments :slug="recipe.slug" />
      </article>

      <RecipeMediaUpload
        v-if="!editingRecipe"
        :slug="recipe.slug"
        :cover-hint="!recipe.images.length"
        @uploaded="onUploaded"
      />
    </template>
  </section>
</template>

<style scoped>
.recipe-page {
  padding: 2rem 0 4rem;
}

.page-title {
  margin: 1.25rem 0 0.5rem;
}

h2 {
  margin: 0 0 1rem;
  font-size: 1.125rem;
}

article > section {
  margin-top: 3rem;
}

.description {
  max-width: 40rem;
  margin: 0 0 0.75rem;
  color: var(--color-muted);
  font-size: 1.0625rem;
  overflow-wrap: anywhere;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--color-muted);
  font-size: 0.875rem;
}

.meta li + li::before {
  content: '·';
  margin: 0 0.5rem;
}

.cover {
  display: block;
  width: 100%;
  height: auto;
  max-height: 30rem;
  margin-top: 1.75rem;
  border-radius: var(--radius-large);
  object-fit: cover;
  background: var(--color-subtle);
}

.body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 2.5rem 3.5rem;
  margin-top: 3rem;
}

/* The editor needs the full width; the steps move below it. */
.ingredients.editing {
  grid-column: 1 / -1;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}

.edit {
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

.edit:hover {
  color: var(--color-text);
}

.edit.danger,
.edit.danger:hover {
  color: var(--color-danger);
}

.toolbar {
  display: flex;
  gap: 1.25rem;
  margin-top: 1.25rem;
}

.confirm {
  margin-top: 1rem;
  padding: 0.9rem 1rem;
  border: 1px solid var(--color-danger);
  border-radius: var(--radius);
}

.confirm p {
  margin: 0 0 0.85rem;
}

.form {
  display: grid;
  gap: 1.5rem;
  max-width: 36rem;
  margin-top: 1.5rem;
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

.button.danger {
  border-color: var(--color-danger);
  background: var(--color-danger);
}

.cancel {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-muted);
  font: inherit;
  cursor: pointer;
}

.cancel:hover {
  color: var(--color-text);
}

.empty {
  margin: 0;
  color: var(--color-muted);
}

.ingredients > ul {
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-wrap: anywhere;
}

.ingredients > ul > li {
  padding: 0.55rem 0;
  border-bottom: 1px solid var(--color-border);
}

.ingredients > ul > li:first-child {
  padding-top: 0;
}

.steps ol {
  display: grid;
  gap: 1rem;
  margin: 0;
  padding-left: 1.25rem;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.steps li::marker {
  color: var(--color-muted);
  font-variant-numeric: tabular-nums;
}

.steps li {
  padding-left: 0.35rem;
}

.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.gallery img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: var(--radius);
  object-fit: cover;
  aspect-ratio: 4 / 3;
  background: var(--color-subtle);
}

.videos {
  display: grid;
  gap: 1rem;
}

.videos video {
  display: block;
  width: 100%;
  max-height: 32rem;
  border-radius: var(--radius-large);
  background: #000;
}

.notice {
  margin: 1.25rem 0 0;
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-danger);
  border-radius: var(--radius);
  color: var(--color-danger);
}

@media (max-width: 700px) {
  .body {
    grid-template-columns: 1fr;
  }
}
</style>
