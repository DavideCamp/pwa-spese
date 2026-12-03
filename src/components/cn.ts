import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...values: Array<string | undefined | false>) {
  return twMerge(clsx(values))
}
