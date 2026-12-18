import { getSettings } from '@/lib/data'
import { whatsappLink } from '@/lib/site'

import { WhatsAppIcon } from './WhatsAppIcon'

export async function WhatsAppButton() {
  const settings = await getSettings()
  const href = whatsappLink(settings.whatsapp, 'Hello, I found you on the Okoro Series website.')
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="print:hidden fixed right-4 bottom-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105"
      aria-label="Chat on WhatsApp"
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  )
}
