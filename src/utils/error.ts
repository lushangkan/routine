const FALLBACK_MESSAGE = '发生未知错误，请稍后再试'

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && typeof error.message === 'string' && error.message.trim().length > 0) {
    return abbreviate(error.message)
  }

  if (typeof error === 'string' && error.trim().length > 0) {
    return abbreviate(error)
  }

  if (error && typeof error === 'object') {
    const maybeMessage = (error as { message?: unknown }).message
    if (typeof maybeMessage === 'string' && maybeMessage.trim().length > 0) {
      return abbreviate(maybeMessage)
    }
  }

  try {
    const stringified = String(error)
    if (stringified && stringified !== '[object Object]') {
      return abbreviate(stringified)
    }
  } catch (stringifyError) {
    console.warn('[error-utils] Failed to stringify error', stringifyError)
  }

  return FALLBACK_MESSAGE
}

function abbreviate(message: string, maxLength = 120) {
  const trimmed = message.trim()
  if (!trimmed) return FALLBACK_MESSAGE
  if (trimmed.length <= maxLength) {
    return trimmed
  }
  return `${trimmed.slice(0, maxLength - 1)}…`
}
