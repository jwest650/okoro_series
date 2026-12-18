import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'

import { s3Config } from '@/lib/storage'

import { AuthorStudio } from './AuthorStudio'
import { StudioStepNav } from './StudioStepNav'

/**
 * Author Studio as its own admin page (/admin/studio).
 * Custom admin pages are not protected automatically, so this checks for a
 * signed-in admin itself.
 */
export function AuthorStudioView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  if (!req.user || req.user.collection !== 'users') redirect('/admin/login?redirect=%2Fadmin%2Fstudio')

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={req.user}
      viewType="studio"
      visibleEntities={visibleEntities}
    >
      <StudioStepNav />
      <Gutter>
        <div className="studio-page">
          <AuthorStudio directUploads={Boolean(s3Config())} />
        </div>
      </Gutter>
    </DefaultTemplate>
  )
}
