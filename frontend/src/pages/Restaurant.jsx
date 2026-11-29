import { useCallback, useState } from 'react'
import { MapPin, Search, ShoppingBag } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Badge, Empty, Photo, Quantity, State } from '../components/UI'
import { useCart } from '../contexts/Cart'
import { useResource } from '../hooks/useResource'
import { categories } from '../services/categories'
import { menu } from '../services/menu'
import { restaurants } from '../services/restaurants'
import { money } from '../utils/format'

export function Restaurant() {
  const { id } = useParams()
  const load = useCallback(signal => Promise.all([restaurants.get(id, signal), categories.list(id, signal), menu.list(id, signal)]), [id])
  const resource = useResource(load)
  const cart = useCart()
  const [query, setQuery] = useState('')
  return <div className="container section"><Link className="text-link" to="/restaurants">All restaurants</Link>
    <State resource={resource}>{([restaurant, groups, items]) => {
      const visible = items.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase()))
      const known = new Set(groups.map(group => group.id))
      const sections = [...groups, { id: null, name: 'Other dishes' }]
      return <>
        <section className="restaurant-banner"><div><p className="eyebrow"><MapPin size={16}/>{restaurant.location}</p><h1>{restaurant.name}</h1><p>{restaurant.description}</p><p>{[restaurant.address, restaurant.phone].filter(Boolean).join(' · ')}</p><Badge status={restaurant.open ? 'OPEN' : 'CLOSED'}/></div><Photo src={restaurant.imageUrl}/></section>
        <div className="section-head menu-head"><h2>Explore the menu</h2><label className="search"><Search size={19}/><input aria-label="Search menu" placeholder="Find a dish" value={query} onChange={event => setQuery(event.target.value)}/></label></div>
        {!visible.length && <Empty title={query ? 'No dishes match your search' : 'This menu is empty'}/>}
        {sections.map(group => {
          const dishes = visible.filter(item => group.id === null ? !known.has(item.categoryId) : item.categoryId === group.id)
          if (!dishes.length) return null
          return <section className="menu-group" key={group.id ?? 'other'}><h3>{group.name}</h3><div className="grid-cards">{dishes.map(item => {
            const quantity = cart.items.find(line => line.id === item.id)?.quantity
            const available = item.available && restaurant.open
            return <article className="panel dish" key={item.id}><Photo src={item.imageUrl} alt={item.name}/><div className="card-body">
              <h3>{item.name}</h3><p>{item.description}</p><div className="section-head"><strong>{money(item.price)}</strong>
              {!available ? <Badge status="UNAVAILABLE"/> : quantity ? <Quantity value={quantity} onChange={delta => cart.change(item.id, delta)}/> : <button className="button small" onClick={() => {
                if (cart.items.length && cart.items[0].restaurantId !== item.restaurantId) return toast.error('Your cart contains dishes from another restaurant. Clear it to start a new order.')
                cart.add(item)
                toast.success('Added to cart')
              }}>Add</button>}</div></div></article>
          })}</div></section>
        })}
        {cart.count > 0 && <Link to="/cart" className="button floating-cart"><ShoppingBag size={19}/> View cart · {cart.count}</Link>}
      </>
    }}</State>
  </div>
}
