const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
]

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" })

// "3 hours ago", "yesterday", "just now"
export const timeAgo = (iso: string | null | undefined): string => {
  if (!iso) return "never"
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return "just now"
}

// "4m", "2h", "3d": for readouts and mono columns. "never" with no time.
export const shortAgo = (iso: string | null | undefined): string => {
  if (!iso) return "never"
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (minutes < 60) return `${minutes}m`
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)}h`
  return `${Math.round(minutes / 1440)}d`
}

export const pluralize = (count: number, word: string, plural = `${word}s`) =>
  `${count.toLocaleString()} ${count === 1 ? word : plural}`

// Validation messages from a failed API call ({ errors: [...] } or { error: "..." }).
export const errorMessage = (error: unknown): string | null => {
  if (!error) return null
  const body = (error as { body?: { errors?: string[]; error?: string } }).body
  return body?.errors?.join(" ") ?? body?.error ?? "Something went wrong."
}

// A duration in seconds, at one sensible unit: "45 min", "5.2 h", "3.1 days". Signed.
export const duration = (seconds: number | null | undefined): string => {
  if (seconds === null || seconds === undefined) return "—"
  const sign = seconds < 0 ? "−" : ""
  const abs = Math.abs(seconds)
  if (abs < 3600) return `${sign}${Math.round(abs / 60)} min`
  if (abs < 48 * 3600) return `${sign}${(abs / 3600).toFixed(1)} h`
  return `${sign}${(abs / 86400).toFixed(1)} days`
}

export const percent = (rate: number | null | undefined): string =>
  rate === null || rate === undefined ? "—" : `${Math.round(rate * 100)}%`
