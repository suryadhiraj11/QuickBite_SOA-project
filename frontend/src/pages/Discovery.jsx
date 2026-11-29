import { useState } from 'react'
import { MapPin, Search, Star, UtensilsCrossed } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { homeFor, useAuth } from '../contexts/Auth'
import { Empty, Photo, State } from '../components/UI'
import { useResource } from '../hooks/useResource'
import { restaurants } from '../services/restaurants'

function RestaurantCard({ restaurant }) {
  return <Link className="restaurant-card" to={'/restaurants/' + restaurant.id}>
    <Photo src={restaurant.imageUrl}/><div className="card-body"><div className="section-head"><h3>{restaurant.name}</h3><span className={'badge ' + (restaurant.open ? 'status-delivered' : 'status-cancelled')}>{restaurant.open ? 'Open' : 'Closed'}</span></div>
    <p className="clamp">{restaurant.description || restaurant.address || 'View restaurant and menu'}</p>
    <div className="card-meta"><span><MapPin size={15}/>{restaurant.location}</span><span><Star size={15}/>{restaurant.rating > 0 ? Number(restaurant.rating).toFixed(1) : 'Unrated'}</span></div></div>
  </Link>
}
export function Home() {
  const { session } = useAuth()
  const [query, setQuery] = useState('')
  const [params, setParams] = useSearchParams()
  const reducedMotion = useReducedMotion()
  const isCustomer = session?.role === 'CUSTOMER'
  const resource = useResource(restaurants.list, { enabled: isCustomer })
  if (session && !isCustomer) return <Navigate replace to={homeFor(session.role)}/>
  return <>
    <section className="hero"><div className="container hero-grid">
      <motion.div className="hero-copy" initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow"><UtensilsCrossed size={16}/> The local food edit</div>
        <h1>Good food.<br/><em>Closer than ever.</em></h1>
        <p>Discover local kitchens, find your next favourite, and follow your order all the way to your door.</p>
        {isCustomer ? <form className="search hero-search" onSubmit={event => { event.preventDefault(); setParams(query.trim() ? { q: query.trim() } : {}); document.getElementById('discover').scrollIntoView() }}>
          <Search size={20}/><input aria-label="Search restaurants" placeholder="Search by restaurant name" value={query} onChange={event => setQuery(event.target.value)}/><button className="button">Find food</button>
        </form> : <div className="actions"><Link className="button" to="/login">Explore restaurants</Link><Link className="button secondary" to="/register" state={{ role: 'RESTAURANT_OWNER' }}>Join as a restaurant</Link></div>}
      </motion.div>
      <div className="hero-image" role="img" aria-label="Indian curry with naan and chutney"/>
    </div></section>
    {isCustomer && <section className="container section" id="discover"><State resource={resource}>{data => {
      const featured = data.filter(restaurant => restaurant.open).sort((a,b) => (b.rating || 0) - (a.rating || 0)).slice(0, 3)
      return <>{!params.get('q') && featured.length > 0 && <><div className="section-head"><h2>Featured restaurants</h2><Link className="text-link" to="/restaurants">Browse all</Link></div><div className="grid-cards">{featured.map(restaurant => <RestaurantCard key={restaurant.id} restaurant={restaurant}/>)}</div></>}<DiscoveryList data={data} key={params.get('q') || ''} initialQuery={params.get('q') || ''}/></>
    }}</State></section>}
  </>
}
function DiscoveryList({ data, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery)
  const [location, setLocation] = useState('')
  const [open, setOpen] = useState(false)
  const locations = [...new Set(data.map(restaurant => restaurant.location))].filter(Boolean).sort()
  const filtered = data.filter(restaurant => restaurant.name.toLowerCase().includes(query.trim().toLowerCase()) && (!location || restaurant.location === location) && (!open || restaurant.open))
  return <section className="discovery"><div className="section-head"><h2>Explore restaurants</h2><span className="muted">{filtered.length} found</span></div>
    <div className="filters"><label className="search"><Search size={19}/><input aria-label="Restaurant name" placeholder="Search by name" value={query} onChange={event => setQuery(event.target.value)}/></label>
    <select aria-label="Location" value={location} onChange={event => setLocation(event.target.value)}><option value="">All locations</option>{locations.map(value => <option key={value}>{value}</option>)}</select>
    <label className="check"><input type="checkbox" checked={open} onChange={event => setOpen(event.target.checked)}/> Open now</label></div>
    {filtered.length ? <div className="grid-cards">{filtered.map(restaurant => <RestaurantCard key={restaurant.id} restaurant={restaurant}/>)}</div> : <Empty title="No restaurants found"><button className="button secondary" onClick={() => { setQuery(''); setLocation(''); setOpen(false) }}>Clear filters</button></Empty>}
  </section>
}
export function Discovery() {
  const resource = useResource(restaurants.list)
  return <div className="container section"><State resource={resource}>{data => <DiscoveryList data={data}/>}</State></div>
}
