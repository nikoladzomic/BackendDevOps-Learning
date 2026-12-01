import axios from 'axios'

// Vraca poruku iz odgovora servera ako postoji, inace rezervnu poruku
export function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const message = (err.response?.data as { message?: string } | undefined)?.message
    if (message) return message
  }
  return fallback
}