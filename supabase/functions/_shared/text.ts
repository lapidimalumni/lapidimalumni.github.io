// Control characters, and the invisible marks that can reorder the text around
// them (bidi overrides). Emoji joiners are left alone.
// deno-lint-ignore no-control-regex
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g

/**
 * Tidy member-written text. It is stored as plain text and must be rendered as
 * plain text: this is not an HTML sanitizer, React's escaping is the XSS guard.
 */
export function cleanText(value: unknown, { multiline = false } = {}): string {
  if (typeof value !== 'string') return ''
  const text = value.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(UNSAFE, '')
  return (multiline ? text.replace(/\n{3,}/g, '\n\n') : text.replace(/\s+/g, ' ')).trim()
}

/** A web address, '' when left empty, or null if it isn't a plain http(s) one. */
export function cleanLink(value: unknown): string | null {
  const text = cleanText(value)
  if (!text) return ''
  if (!/^https?:\/\/\S+$/i.test(text)) return null
  try {
    const url = new URL(text)
    // "https://google.com@evil.com" goes to evil.com
    return url.username || url.password ? null : url.href
  } catch {
    return null
  }
}

/** Length in characters as Postgres counts them (an emoji is 1, not 2). */
export const textLength = (text: string) => [...text].length
