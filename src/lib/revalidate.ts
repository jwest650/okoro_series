import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

/**
 * Public pages are cached; refresh them whenever the team edits content so
 * changes appear immediately. No-op outside the Next.js runtime (e.g. seeding).
 */
async function refresh() {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    /* not running inside Next.js */
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = async ({ doc, previousDoc, operation }) => {
  // Draft-only saves (e.g. autosave while writing) don't change the public site.
  const draftOnly = operation === 'update' && doc?._status === 'draft' && previousDoc?._status !== 'published'
  if (!draftOnly) await refresh()
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = async ({ doc }) => {
  await refresh()
  return doc
}

export const revalidateGlobal: GlobalAfterChangeHook = async ({ doc }) => {
  await refresh()
  return doc
}

export const revalidateHooks = {
  afterChange: [revalidateAfterChange],
  afterDelete: [revalidateAfterDelete],
}
