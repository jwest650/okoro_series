/**
 * Set a new password for an admin user.
 * Run: pnpm payload run src/seed/set-admin-password.ts -- you@example.com 'NewPassword'
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const [email, password] = process.argv.slice(2).filter((a) => a !== '--')
if (!email || !password || password.length < 8) {
  console.error('Usage: pnpm payload run src/seed/set-admin-password.ts -- <email> <password (8+ chars)>')
  process.exit(1)
}
const payload = await getPayload({ config })
const res = await payload.update({ collection: 'users', where: { email: { equals: email } }, data: { password } })
console.log(res.docs.length ? `Password updated for ${email}` : `No admin user with email ${email}`)
process.exit(0)
