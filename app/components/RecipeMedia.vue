<script setup lang="ts">
import type { MediaOrder, RecipeImage, RecipeVideo } from '~/types'
import { moveId } from '~/utils/recipeMedia'

const props = defineProps<{
  slug: string
  title: string
  images: RecipeImage[]
  videos: RecipeVideo[]
}>()
const emit = defineEmits<{ changed: [] }>()

const { t } = useI18n()
const busyId = ref<string | null>(null)
const errorKey = ref<string | null>(null)

async function run(id: string, action: () => Promise<unknown>) {
  if (busyId.value) {
    return
  }
  busyId.value = id
  errorKey.value = null
  try {
    await action()
    emit('changed')
  } catch {
    errorKey.value = 'recipe.media.error'
  } finally {
    busyId.value = null
  }
}

function move(kind: 'images' | 'videos', id: string, direction: -1 | 1) {
  const items = kind === 'images' ? props.images : props.videos
  const ids = moveId(items.map((item) => item.id), id, direction)
  if (!ids) {
    return
  }
  return run(id, () => $fetch(`/recipes/${encodeURIComponent(props.slug)}/${kind}/order`, {
    baseURL: '/api',
    method: 'PUT',
    body: { ids } satisfies MediaOrder,
  }))
}

function remove(kind: 'images' | 'videos', id: string) {
  return run(id, () => $fetch(`/recipes/${encodeURIComponent(props.slug)}/${kind}/${id}`, {
    baseURL: '/api',
    method: 'DELETE',
  }))
}
</script>

<template>
  <div class="media">
    <p v-if="errorKey" class="error" role="alert">{{ t(errorKey) }}</p>

    <section v-if="images.length">
      <h2>{{ t('recipe.photos') }}</h2>
      <ul class="frames">
        <li v-for="(image, index) in images" :key="image.id">
          <img
            :src="image.url"
            :alt="t('recipe.imageAlt', { title, number: index + 1 })"
            :width="image.width ?? undefined"
            :height="image.height ?? undefined"
            loading="lazy"
            decoding="async"
          />
          <p v-if="index === 0" class="cover">{{ t('recipe.media.cover') }}</p>
          <div class="controls">
            <button
              class="text-button"
              type="button"
              :disabled="busyId !== null || index === 0"
              @click="move('images', image.id, -1)"
            >
              {{ t('recipe.media.moveEarlier') }}
            </button>
            <button
              class="text-button"
              type="button"
              :disabled="busyId !== null || index === images.length - 1"
              @click="move('images', image.id, 1)"
            >
              {{ t('recipe.media.moveLater') }}
            </button>
            <button
              class="text-button danger"
              type="button"
              :disabled="busyId !== null"
              @click="remove('images', image.id)"
            >
              {{ t('recipe.media.remove') }}
            </button>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="videos.length">
      <h2>{{ t('recipe.videos') }}</h2>
      <ul class="frames">
        <li v-for="video in videos" :key="video.id">
          <video controls playsinline preload="metadata">
            <source :src="video.url" :type="video.content_type" />
          </video>
          <div class="controls">
            <button
              class="text-button"
              type="button"
              :disabled="busyId !== null || video.id === videos[0]?.id"
              @click="move('videos', video.id, -1)"
            >
              {{ t('recipe.media.moveEarlier') }}
            </button>
            <button
              class="text-button"
              type="button"
              :disabled="busyId !== null || video.id === videos[videos.length - 1]?.id"
              @click="move('videos', video.id, 1)"
            >
              {{ t('recipe.media.moveLater') }}
            </button>
            <button
              class="text-button danger"
              type="button"
              :disabled="busyId !== null"
              @click="remove('videos', video.id)"
            >
              {{ t('recipe.media.remove') }}
            </button>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.media {
  margin-top: 3rem;
}

.media section + section {
  margin-top: 2rem;
}

h2 {
  margin: 0 0 1rem;
  font-size: 1.125rem;
}

.frames {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

img,
video {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: var(--radius);
  background: var(--color-subtle);
}

.cover {
  margin: 0.4rem 0 0;
  color: var(--color-muted);
  font-size: 0.75rem;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.75rem;
  margin-top: 0.45rem;
}

.text-button {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-muted);
  font: inherit;
  font-size: 0.8125rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.text-button:hover:not(:disabled) {
  color: var(--color-text);
}

.text-button.danger {
  color: var(--color-danger);
}

.text-button:disabled {
  opacity: 0.45;
  cursor: default;
}

.error {
  margin: 0 0 1rem;
  color: var(--color-danger);
}
</style>
