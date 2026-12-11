export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      credentials: 'same-origin',
      ...(body === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Could not reach SmartExpanse. Check your connection and try again.', { cause: error })
  }
  if (response.status === 204) return

  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload) {
    const details = payload?.details?.map(({ message }) => message).join(' ')
    throw new ApiError(response.status, details || payload?.error || 'The API is unavailable. Try again in a moment.')
  }
  return payload.data
}
