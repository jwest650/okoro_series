'use client'

import { useStepNav } from '@payloadcms/ui'
import { useEffect } from 'react'

/** Shows the page name (default "Author Studio") in the admin's top breadcrumb. */
export function StudioStepNav({ label = 'Author Studio' }: { label?: string }) {
  const { setStepNav } = useStepNav()
  useEffect(() => {
    setStepNav([{ label }])
  }, [setStepNav, label])
  return null
}
