import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="section">
      <div className="container-x max-w-xl text-center">
        <p className="eyebrow mb-3">404</p>
        <h1 className="text-4xl">This page could not be found</h1>
        <p className="mt-4 text-muted">It may have moved, or the link may be incomplete.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn-dark">Home</Link>
          <Link href="/books" className="btn-outline">Bookshop</Link>
        </div>
      </div>
    </section>
  )
}
