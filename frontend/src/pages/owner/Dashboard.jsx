import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { CircleCheck, ClipboardList, CookingPot, IndianRupee, Store, Utensils } from 'lucide-react'
import { Badge, Empty, State } from '../../components/UI'
import { useResource } from '../../hooks/useResource'
import { menu } from '../../services/menu'
import { orders } from '../../services/orders'
import { restaurants } from '../../services/restaurants'
import { activeOrder, date, money, statusLabel } from '../../utils/format'
import { OwnerHeading } from './Management'

async function loadDashboard(signal) {
  const owned = await restaurants.owned(signal)
  const data = await Promise.all(owned.map(async restaurant => {
    const [items, records] = await Promise.all([menu.list(restaurant.id, signal), orders.restaurant(restaurant.id, signal)])
    return { items, records, restaurant }
  }))
  return { owned, data }
}
export function Dashboard() {
  const resource = useResource(loadDashboard, { interval: 15000 })
  return <><OwnerHeading title="Overview"/><State resource={resource}>{({ owned, data }) => {
    const records = data.flatMap(entry => entry.records).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    const delivered = records.filter(order => order.status === 'DELIVERED')
    const counts = new Map()
    for (const order of records) counts.set(order.status, (counts.get(order.status) || 0) + 1)
    const chart = [...counts].map(([status, count]) => ({ status: statusLabel(status), count }))
    const stats = [
      ['Restaurants', owned.length, Store],
      ['Menu items', data.reduce((sum, entry) => sum + entry.items.length, 0), Utensils],
      ['Incoming orders', counts.get('PLACED') || 0, ClipboardList],
      ['Active orders', records.filter(order => order.status !== 'PLACED' && activeOrder(order)).length, CookingPot],
      ['Delivered orders', delivered.length, CircleCheck],
      ['Delivered order value', money(delivered.reduce((sum, order) => sum + Number(order.totalAmount), 0)), IndianRupee],
    ]
    return <><div className="metric-grid">{stats.map(([label, value, Icon]) => <div key={label} className="panel metric"><Icon size={21}/><p>{label}</p><strong>{value}</strong></div>)}</div>
      <div className="dashboard-grid"><section className="panel section-panel"><h2>Order status distribution</h2>{chart.length ? <div className="chart" role="img" aria-label={chart.map(entry => entry.status + ': ' + entry.count).join(', ')}><ResponsiveContainer width="100%" height={Math.max(260, chart.length * 35)}><BarChart data={chart} layout="vertical" margin={{ left: 12, right: 20 }}><XAxis type="number" allowDecimals={false}/><YAxis dataKey="status" type="category" width={108} tick={{ fontSize: 12 }}/><Tooltip/><Bar dataKey="count" name="Orders" fill="#F97316" radius={[0, 4, 4, 0]}/></BarChart></ResponsiveContainer></div> : <Empty title="No order data yet"/>}</section>
      <section className="panel section-panel"><h2>Recent orders</h2>{records.length ? records.slice(0, 6).map(order => <div className="recent" key={order.id}><div><strong>#{order.id} · {owned.find(item => item.id === order.restaurantId)?.name}</strong><p>{date(order.createdAt)} · {money(order.totalAmount)}</p></div><Badge status={order.status}/></div>) : <Empty title="No recent orders"/>}</section></div></>
  }}</State></>
}
