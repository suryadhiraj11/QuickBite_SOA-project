import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Minus, Plus, Utensils, X } from 'lucide-react'
import { errorMessage } from '../services/client'
import { actionLabel, money, statusLabel } from '../utils/format'

export function State({ resource, children }) {
  if (resource.error && !resource.data) return <div className="state" role="alert"><AlertCircle/><p>{errorMessage(resource.error)}</p><button className="button secondary" onClick={resource.reload}>Try again</button></div>
  if (resource.loading || resource.data === null) return <div className="grid-cards" aria-label="Loading" aria-busy="true">{[0,1,2].map(id => <div className="skeleton" key={id}/>)}</div>
  return <>{resource.error && <p className="inline-error" role="status">{errorMessage(resource.error)} <button onClick={resource.reload}>Refresh</button></p>}{children(resource.data)}</>
}
export function Empty({ title, children }) {
  return <div className="state"><Utensils size={30}/><h3>{title}</h3>{children}</div>
}
export function Photo({ src, className = '', alt = '' }) {
  const [failed, setFailed] = useState(null)
  const image = src && failed !== src ? src : '/food.jpg'
  return <div className={'photo ' + className}><img src={image} alt={alt} loading="lazy" onError={() => setFailed(src)}/></div>
}
export function Quantity({ value, onChange }) {
  return <div className="quantity"><button type="button" aria-label="Decrease quantity" onClick={() => onChange(-1)}><Minus size={15}/></button><span>{value}</span><button type="button" aria-label="Increase quantity" onClick={() => onChange(1)}><Plus size={15}/></button></div>
}
export function Badge({ status }) {
  return <span className={'badge status-' + status.toLowerCase()}>{statusLabel(status)}</span>
}
export function OrderLines({ items }) {
  return <ul className="order-lines">{items.map(item => <li key={item.id}><span>{item.quantity} × {item.itemName}</span><strong>{money(item.subtotal)}</strong></li>)}</ul>
}
export function OrderActions({ statuses, onStatus, disabled }) {
  return <div className="actions">{statuses.map(status => <button className={'button ' + (['REJECTED', 'CANCELLED'].includes(status) ? 'secondary' : '')} key={status} disabled={disabled} onClick={() => onStatus(status)}>{actionLabel[status]}</button>)}</div>
}
export function Modal({ title, children, onClose }) {
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="section-head"><h2>{title}</h2><button className="icon" aria-label="Close dialog" onClick={onClose}><X size={22}/></button></div>{children}
  </dialog>
}
