import { ClipboardList, CookingPot, LayoutDashboard, LogOut, ShoppingBag, Store, UserRound, Utensils, UtensilsCrossed } from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { homeFor, useAuth } from '../contexts/Auth'
import { useCart } from '../contexts/Cart'

export function Brand({ to = '/' }) {
  return <Link className="brand" to={to}><span><UtensilsCrossed size={22}/></span>Quick<span className="brand-accent">Bite</span></Link>
}
export function Guard({ role }) {
  const { session } = useAuth()
  const location = useLocation()
  if (!session) return <Navigate to="/login" state={{ from: location.pathname }} replace/>
  return !role || session.role === role ? <Outlet/> : <Navigate to={homeFor(session.role)} replace/>
}
export function StoreLayout() {
  const { session, logout } = useAuth()
  const { count } = useCart()
  return <>
    <header className="header"><div className="container nav"><Brand to={homeFor(session?.role)}/><nav aria-label="Main navigation">
      {session?.role === 'CUSTOMER' && <><NavLink to="/restaurants" aria-label="Explore"><Store size={18}/><span>Explore</span></NavLink><NavLink to="/orders" aria-label="Orders"><ClipboardList size={18}/><span>Orders</span></NavLink><NavLink to="/cart" aria-label={'Cart, ' + count + ' items'}><ShoppingBag size={18}/><span>Cart</span><b>{count}</b></NavLink></>}
      {session?.role === 'CUSTOMER' && <NavLink to="/profile" aria-label="Profile"><UserRound size={18}/><span>Profile</span></NavLink>}
      {session ? <button className="icon" onClick={logout} aria-label="Sign out"><LogOut size={19}/></button> : <Link to="/login" className="button small">Sign in</Link>}
    </nav></div></header>
    <main><Outlet/></main>
    <footer><div className="container"><Brand/><span>Local kitchens. Good food.</span></div></footer>
  </>
}
const links = [['', 'Overview', LayoutDashboard], ['restaurants','Restaurants', Store], ['categories','Categories', Utensils], ['menu','Menu items', CookingPot], ['orders','Orders', ClipboardList], ['profile','Profile', UserRound]]
export function OwnerLayout() {
  const { session, logout } = useAuth()
  return <div className="owner-shell"><aside className="sidebar"><Brand to="/owner"/><p className="eyebrow">Owner workspace</p><nav aria-label="Owner navigation">{links.map(([path,label,Icon]) => <NavLink end={!path} to={'/owner' + (path ? '/' + path : '')} key={label}><Icon size={19}/>{label}</NavLink>)}</nav><div className="sidebar-account"><small title={session.email}>{session.email}</small><button onClick={logout}><LogOut size={18}/> Sign out</button></div></aside><main className="owner-main"><Outlet/></main></div>
}
