import { UserRound } from 'lucide-react'
import { useAuth } from '../contexts/Auth'

const roleLabels = {
  CUSTOMER: 'Customer',
  RESTAURANT_OWNER: 'Restaurant owner',
}

export function Profile({ storefront = false }) {
  const { session } = useAuth()
  return <section className={storefront ? 'container section' : undefined}>
    <h1>Your profile</h1>
    <div className="panel section-panel profile-card">
      <div className="profile-icon"><UserRound size={25} aria-hidden="true"/></div>
      <dl>
        <dt>Email address</dt>
        <dd>{session.email}</dd>
        <dt>Account type</dt>
        <dd>{roleLabels[session.role]}</dd>
      </dl>
    </div>
  </section>
}
