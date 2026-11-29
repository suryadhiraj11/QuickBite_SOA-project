import { useCallback, useState } from 'react'
import toast from 'react-hot-toast'
import { Badge, Empty, OrderActions, OrderLines, State } from '../../components/UI'
import { useResource } from '../../hooks/useResource'
import { errorMessage } from '../../services/client'
import { orders } from '../../services/orders'
import { activeOrder, date, money, ownerActions, statusLabel, timeline } from '../../utils/format'
import { WithRestaurant } from './Management'

function Queue({ id }) {
  const load = useCallback(signal => orders.restaurant(id, signal), [id])
  const resource = useResource(load, { interval: 8000 })
  const [filter, setFilter] = useState('')
  const [busy, setBusy] = useState(null)
  async function update(orderId, status) {
    setBusy(orderId)
    try { await orders.status(orderId, status); toast.success('Order ' + statusLabel(status).toLowerCase()) }
    catch (failure) { toast.error(errorMessage(failure, 'Could not update the order.')) }
    finally { setBusy(null); resource.reload() }
  }
  return <State resource={resource}>{data => {
    const visible = data.filter(order => !filter || (filter === 'ACTIVE' ? activeOrder(order) && order.status !== 'PLACED' : order.status === filter))
    return <><div className="filters"><select aria-label="Filter orders" value={filter} onChange={event => setFilter(event.target.value)}>
      <option value="">All orders ({data.length})</option><option value="PLACED">Incoming ({data.filter(order => order.status === 'PLACED').length})</option><option value="ACTIVE">In progress</option>
      {[...timeline.slice(1), 'REJECTED', 'CANCELLED', 'PAYMENT_FAILED'].map(status => <option key={status} value={status}>{statusLabel(status)}</option>)}
    </select><span className="muted">Refreshes every 8 seconds</span></div>
    {visible.length ? <div className="grid-cards queue">{visible.map(order => <article className="panel section-panel" key={order.id}>
      <div className="section-head"><h3>Order #{order.id}</h3><Badge status={order.status}/></div>
      <p className="muted">{date(order.createdAt)}</p><OrderLines items={order.items}/>
      <div className="section-head total"><span>Order value</span><strong>{money(order.totalAmount)}</strong></div>
      <h4>Delivery address</h4><p className="address">{order.deliveryAddress}</p>
      <OrderActions statuses={ownerActions[order.status] || []} onStatus={status => update(order.id, status)} disabled={busy !== null}/>
    </article>)}</div> : <Empty title="No orders in this view"/>}</>
  }}</State>
}
export function OwnerOrders() {
  return <WithRestaurant title="Kitchen orders">{id => <Queue key={id} id={id}/>}</WithRestaurant>
}
