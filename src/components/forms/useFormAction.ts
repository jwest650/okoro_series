'use client'

import { useActionState } from 'react'

import type { FormState } from '@/app/(frontend)/actions/forms'

type Counted = FormState & { attempt?: number }

/**
 * useActionState plus a key that changes after every submit. Put it on the
 * <form> so it remounts with the returned `values` as defaults: React resets
 * forms after an action, which would otherwise wipe what the visitor typed.
 */
export function useFormAction(serverAction: (prev: FormState, fd: FormData) => Promise<FormState>) {
  const [state, action, pending] = useActionState<Counted, FormData>(
    async (prev, fd) => ({ ...(await serverAction(prev, fd)), attempt: (prev.attempt ?? 0) + 1 }),
    { ok: false, attempt: 0 },
  )
  return [state, action, pending, `attempt-${state.attempt ?? 0}`] as const
}
