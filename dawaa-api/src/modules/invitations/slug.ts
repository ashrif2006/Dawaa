import { randomBytes } from 'node:crypto';

export function generateSlug(groomEn: string, brideEn: string): string {
  const base =
    `${groomEn}-${brideEn}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40)
      .replace(/^-+|-+$/g, '') || 'wedding';

  return `${base}-${randomBytes(4).toString('hex')}`; // ahmed-sara-9f3a1c7e
}