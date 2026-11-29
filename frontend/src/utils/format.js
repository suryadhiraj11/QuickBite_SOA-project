export const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
export const money = value => currency.format(value)
export const date = value => value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : ''
export const timeline = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED']
export const activeOrder = order => timeline.indexOf(order.status) >= 0 && order.status !== 'DELIVERED'
export const statusLabel = status => (status || '').toLowerCase().replaceAll('_', ' ').replace(/^./, char => char.toUpperCase())
export const ownerActions = { PLACED: ['ACCEPTED', 'REJECTED'], ACCEPTED: ['PREPARING'], PREPARING: ['READY'], READY: ['OUT_FOR_DELIVERY'], OUT_FOR_DELIVERY: ['DELIVERED'] }
export const actionLabel = { ACCEPTED: 'Accept', REJECTED: 'Reject', PREPARING: 'Start preparing', READY: 'Mark ready', OUT_FOR_DELIVERY: 'Send for delivery', DELIVERED: 'Mark delivered', CANCELLED: 'Cancel order' }
