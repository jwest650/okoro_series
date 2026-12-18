'use client'

import { useState } from 'react'

/** Submit button that says the file is being prepared (stamping a PDF takes a moment). */
export function DownloadButton({ label }: { label: string }) {
  const [preparing, setPreparing] = useState(false)
  return (
    <>
      <button
        type="submit"
        className="btn-dark w-full justify-center sm:w-auto"
        onClick={(e) => {
          if (!e.currentTarget.form?.checkValidity()) return
          setPreparing(true)
          // The page stays put while the browser saves the file; allow another try after a while.
          window.setTimeout(() => setPreparing(false), 10000)
        }}
        aria-disabled={preparing}
      >
        {preparing ? 'Preparing your file…' : label}
      </button>
      {preparing && (
        <p className="mt-3 text-sm text-muted" role="status">
          Your personalised copy is being prepared. It will appear in your downloads in a few seconds.
        </p>
      )}
    </>
  )
}
