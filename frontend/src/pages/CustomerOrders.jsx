import { useCallback, useState } from 'react'
import { Check, Clock } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Badge, Empty, Modal, OrderActions, OrderLines, State } from '../components/UI'
import { useResource } from '../hooks/useResource'
import { errorMessage } from '../services/client'
import { orders } from '../services/orders'
import { activeOrder, date, money, statusLabel, timeline } from '../utils/format'

export function CustomerOrders() {
  const resource = useResource(orders.mine)
  return <div className="container section"><h1>Your orders</h1><State resource={resource}>{data => data.length ? <div className="grid-cards">{data.map(order => <article className="panel section-panel" key={order.id}>
    <div className="section-head"><h3>Order #{order.id}</h3><Badge status={order.status}/></div><p className="muted">{date(order.createdAt)}</p>
    <OrderLines items={order.items}/><div className="section-head total"><Link className="text-link" to={'/orders/' + order.id}>Order details</Link><strong>{money(order.totalAmount)}</strong></div>
  </article>)}</div> : <Empty title="You haven’t placed an order yet"><Link className="button" to="/restaurants">Explore restaurants</Link></Empty>}</State></div>
}
export function Tracking() {
  const { id } = useParams()
  const { state } = useLocation()
  const load = useCallback(signal => orders.get(id, signal), [id])
  const resource = useResource(load, { interval: 8000, active: activeOrder })
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  async function cancel() {
    setBusy(true)
    try { await orders.status(id, 'CANCELLED'); toast.success('Order cancelled') }
    catch (error) { toast.error(errorMessage(error, 'Could not cancel this order.')) }
    finally { setConfirm(false); setBusy(false); resource.reload() }
  }
  return <div className="container section"><Link className="text-link" to="/orders">Your orders</Link><h1>{state?.placed ? 'Order confirmed' : 'Track your order'}</h1>
    <State resource={resource}>{order => {
      const current = timeline.indexOf(order.status)
      return <div className="two-col"><section className="panel section-panel"><div className="section-head"><h2>Order #{order.id}</h2><Badge status={order.status}/></div>
        {current >= 0 ? <ol className="timeline">{timeline.map((status, index) => <li key={status} className={index <= current ? 'reached' : ''} aria-current={index === current ? 'step' : undefined}><span>{index < current ? <Check size={16}/> : <Clock size={16}/>}</span>{statusLabel(status)}</li>)}</ol> : <p className="muted">{order.status === 'REJECTED' ? 'The restaurant declined this order.' : order.status === 'CANCELLED' ? 'This order was cancelled.' : statusLabel(order.status)}</p>}
        {order.status === 'PLACED' && <OrderActions statuses={['CANCELLED']} onStatus={() => setConfirm(true)} disabled={busy}/>}
      </section><section className="panel section-panel"><h2>Order details</h2><p className="muted">{date(order.createdAt)}</p><OrderLines items={order.items}/><div className="section-head total"><span>Total</span><strong>{money(order.totalAmount)}</strong></div><h3>Delivery address</h3><p className="address">{order.deliveryAddress}</p></section></div>
    }}</State>
    {confirm && <Modal title="Cancel this order?" onClose={() => { if (!busy) setConfirm(false) }}><p>Cancellation is available while the order is still placed.</p><div className="actions"><button className="button secondary" disabled={busy} onClick={() => setConfirm(false)}>Keep order</button><button className="button danger" disabled={busy} onClick={cancel}>{busy ? 'Cancelling…' : 'Cancel order'}</button></div></Modal>}
  </div>
}
