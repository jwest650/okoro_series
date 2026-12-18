'use client'

import { useStepNav } from '@payloadcms/ui'
import { useEffect } from 'react'

/** Shows "Author Studio" in the admin's top breadcrumb. */
export function StudioStepNav() {
  const { setStepNav } = useStepNav()
  useEffect(() => {
    setStepNav([{ label: 'Author Studio' }])
  }, [setStepNav])
  return null
}
