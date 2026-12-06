<script setup lang="ts">
import type { MealPlanEntry } from '~/types'

defineProps<{
  entry: MealPlanEntry
  memberName: string
  busy: boolean
}>()
defineEmits<{ edit: [], remove: [] }>()

const { t } = useI18n()
const localePath = useLocalePath()
</script>

<template>
  <article class="meal">
    <p class="slot">{{ t(`plan.slots.${entry.slot}`) }}</p>
    <p class="who">{{ memberName }}</p>
    <NuxtLink class="recipe" :to="localePath(`/recipes/${entry.recipe_slug}`)">{{ entry.recipe_title }}</NuxtLink>
    <p v-if="entry.servings" class="servings">{{ t('recipes.meta.servings', { value: entry.servings }) }}</p>
    <div class="actions">
      <button class="text-button quiet" type="button" :disabled="busy" @click="$emit('edit')">
        {{ t('plan.edit.action') }}
      </button>
      <button class="text-button" type="button" :disabled="busy" @click="$emit('remove')">
        {{ t('plan.remove') }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.meal {
  display: grid;
  gap: 0.15rem;
  padding: 0.65rem 0;
  border-top: 1px solid var(--color-border);
}

.slot,
.who,
.servings {
  margin: 0;
}

.slot {
  color: var(--color-muted);
  font-size: 0.75rem;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.who,
.recipe {
  overflow-wrap: anywhere;
}

.who {
  font-size: 0.875rem;
}

.recipe {
  color: inherit;
  font-weight: 600;
  text-decoration: none;
}

.recipe:hover {
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.servings {
  color: var(--color-muted);
  font-size: 0.8125rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.8rem;
  margin-top: 0.25rem;
}

.text-button {
  justify-self: start;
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

.text-button.quiet {
  color: var(--color-muted);
}

.text-button.quiet:hover:not(:disabled) {
  color: var(--color-text);
}

.text-button:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
