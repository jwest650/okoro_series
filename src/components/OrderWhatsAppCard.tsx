import { WhatsAppIcon } from './WhatsAppIcon'

/** "Send order on WhatsApp": opens WhatsApp with the order written out. */
export function OrderWhatsAppCard({
  href,
  title,
  text,
  prominent = false,
}: {
  href: string
  title: string
  text: string
  /** The main next step (WhatsApp ordering), rather than an optional extra. */
  prominent?: boolean
}) {
  return (
    <div
      className={`mt-6 flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between print:hidden ${
        prominent ? 'border-[#1fa855] bg-[#25D366]/[0.12] sm:p-6' : 'border-[#25D366]/40 bg-[#25D366]/[0.07]'
      }`}
    >
      <div>
        <p className={`font-semibold text-ink ${prominent ? 'text-lg' : ''}`}>{title}</p>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`btn shrink-0 gap-2 whitespace-nowrap bg-[#1fa855] text-white hover:bg-[#178c46] ${prominent ? 'px-6 py-3.5 text-[15px]' : ''}`}
      >
        <WhatsAppIcon />
        Send order on WhatsApp
      </a>
    </div>
  )
}
