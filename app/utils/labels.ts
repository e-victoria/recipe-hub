import type { Label } from '~/types'

export function labelText(label: Pick<Label, 'builtin' | 'key' | 'name'>, translate: (key: string) => string): string {
  if (label.builtin) {
    return translate(`label.builtin.${label.key}`)
  }
  return label.name ?? label.key
}
