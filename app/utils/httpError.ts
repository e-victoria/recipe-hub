export function statusCodeOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('statusCode' in error)) {
    return undefined
  }
  const statusCode = (error as { statusCode?: unknown }).statusCode
  return typeof statusCode === 'number' ? statusCode : undefined
}

export function errorDetail(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('data' in error)) {
    return undefined
  }
  const data = (error as { data?: unknown }).data
  if (typeof data !== 'object' || data === null || !('detail' in data)) {
    return undefined
  }
  const detail = (data as { detail?: unknown }).detail
  return typeof detail === 'string' ? detail : undefined
}

// 503 is the assistant being off, 429 is the per-user limit, 422 is a bad request.
export function recipeAssistantErrorKey(statusCode: number | undefined): string {
  if (statusCode === 503) {
    return 'assistant.error.unavailable'
  }
  if (statusCode === 429) {
    return 'assistant.error.tooMany'
  }
  if (statusCode === 422) {
    return 'assistant.error.invalid'
  }
  return 'assistant.error.generic'
}
