<script setup lang="ts">
import type { Label } from '~/types'
import { labelText } from '~/utils/labels'

const props = defineProps<{ label: Label }>()
const { t } = useI18n()
const text = computed(() => labelText(props.label, (key) => t(key)))
</script>

<template>
  <span class="chip">{{ text }}</span>
</template>

<style scoped>
.chip {
  display: inline-block;
  padding: 0.15rem 0.55rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-muted);
  font-size: 0.8125rem;
  line-height: 1.4;
}
</style>
