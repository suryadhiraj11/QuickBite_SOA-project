import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Empty, Quantity, State } from '../components/UI'
import { useCart } from '../contexts/Cart'
import { useResource } from '../hooks/useResource'
import { errorMessage } from '../services/client'
import { menu } from '../services/menu'
import { orders } from '../services/orders'
import { restaurants } from '../services/restaurants'
import { money } from '../utils/format'

export function Checkout({ checkout = false }) {
  const cart = useCart()
  const navigate = useNavigate()
  const restaurantId = cart.items[0]?.restaurantId
  const load = useCallback(signal => Promise.all([restaurants.get(restaurantId, signal), menu.list(restaurantId, signal)]), [restaurantId])
  const resource = useResource(load, { enabled: !!restaurantId })
  const submitting = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [address, setAddress] = useState('')
  async function place(event, valid) {
    event.preventDefault()
    if (!valid || submitting.current) return
    const deliveryAddress = new FormData(event.currentTarget).get('address').trim()
    if (!deliveryAddress) return setError('Enter your delivery address.')
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      const order = await orders.create({ restaurantId, deliveryAddress, items: cart.items.map(item => ({ menuItemId: item.id, quantity: item.quantity })) })
      cart.clear()
      toast.success('Order placed')
      navigate('/orders/' + order.id, { replace: true, state: { placed: true } })
    } catch (failure) {
      setError(errorMessage(failure, 'Could not place this order. Please check your order history before retrying.'))
      resource.reload()
    } finally { submitting.current = false; setBusy(false) }
  }
  return <div className="container section"><h1>{checkout ? 'Checkout' : 'Your cart'}</h1>
    {cart.items.length > 0 && resource.error && (checkout
      ? <Link className="text-link" to="/cart">Back to cart</Link>
      : <button className="text-link" onClick={cart.clear}>Clear cart</button>)}
    {!cart.items.length ? <Empty title="Your cart is empty"><Link className="button" to="/restaurants">Explore restaurants</Link></Empty> : <State resource={resource}>{([restaurant, dishes]) => {
      const byId = new Map(dishes.map(item => [item.id, item]))
      const valid = restaurant.open && cart.items.every(item => byId.get(item.id)?.available)
      const total = cart.items.reduce((sum, item) => sum + (byId.get(item.id)?.price ?? item.price) * item.quantity, 0)
      return <div className="two-col"><section className="panel section-panel"><h2>{restaurant.name}</h2>
        {!restaurant.open && <p className="inline-error">This restaurant is closed.</p>}
        {cart.items.map(item => {
          const live = byId.get(item.id)
          return <div className="cart-line" key={item.id}><div><h3>{live?.name || item.name}</h3><p>{live?.available ? money(live.price) : 'Currently unavailable'}</p></div>
            {checkout ? <span>× {item.quantity}</span> : <><Quantity value={item.quantity} onChange={delta => cart.change(item.id, delta)}/><button className="icon" aria-label={'Remove ' + item.name} onClick={() => cart.remove(item.id)}><Trash2 size={19}/></button></>}
          </div>
        })}
        {checkout ? <Link className="text-link" to="/cart">Edit cart</Link> : <button className="text-link" onClick={cart.clear}>Clear cart</button>}
      </section><section className="panel section-panel"><h2>Order summary</h2><div className="section-head total"><span>Subtotal</span><strong>{money(total)}</strong></div>
        {!valid && <p className="inline-error">Remove unavailable items or choose an open restaurant before ordering.</p>}
        {checkout ? <form className="form" onSubmit={event => place(event, valid)}><label>Delivery address<textarea name="address" value={address} onChange={event => setAddress(event.target.value)} autoComplete="street-address" required rows={4} placeholder="Street, building, apartment and postal code"/></label>
          {error && <p className="inline-error" role="alert">{error}</p>}<button className="button" disabled={!valid || busy}>{busy ? 'Placing order…' : 'Place order'}</button></form> : valid && <Link className="button" to="/checkout">Continue to checkout</Link>}
      </section></div>
    }}</State>}
  </div>
}
