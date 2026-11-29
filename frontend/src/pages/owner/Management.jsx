import { useCallback, useState } from 'react'
import { Edit3, Plus, Search, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Empty, Modal, Photo, State } from '../../components/UI'
import { useResource } from '../../hooks/useResource'
import { categories } from '../../services/categories'
import { errorMessage } from '../../services/client'
import { menu } from '../../services/menu'
import { restaurants } from '../../services/restaurants'
import { money } from '../../utils/format'

export function OwnerHeading({ title, children }) {
  return <header className="owner-heading"><div><p className="eyebrow">Restaurant operations</p><h1>{title}</h1></div>{children}</header>
}
export function RestaurantSelect({ data, id, onChange }) {
  return <label className="restaurant-select">Restaurant<select value={id} onChange={event => onChange(Number(event.target.value))}>{data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
}
export function WithRestaurant({ title, children }) {
  const resource = useResource(restaurants.owned)
  const [selected, setSelected] = useState(null)
  return <State resource={resource}>{data => {
    const id = data.find(item => item.id === selected)?.id ?? data[0]?.id
    return <><OwnerHeading title={title}>{id && <RestaurantSelect data={data} id={id} onChange={setSelected}/>}</OwnerHeading>
      {id ? children(id) : <Empty title="Create a restaurant to get started"><Link className="button" to="/owner/restaurants">Manage restaurants</Link></Empty>}</>
  }}</State>
}
const fields = {
  restaurants: [['name','Restaurant name'], ['description','Description','textarea'], ['location','Location'], ['address','Street address'], ['phone','Phone','tel'], ['imageUrl','Restaurant image URL','url']],
  categories: [['name','Category name']],
  menu: [['name','Dish name'], ['categoryId','Category','select'], ['description','Description','textarea'], ['price','Price (INR)','number'], ['imageUrl','Image URL','url']],
}
const titles = { restaurants: 'Restaurant', categories: 'Category', menu: 'Menu item' }
const services = { restaurants, categories, menu }
const required = ['name', 'location', 'categoryId', 'price']
function Editor({ kind, groups, row, restaurantId, onClose, onSaved }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [imagePreview, setImagePreview] = useState(row.imageUrl || '')
  const [failedPreview, setFailedPreview] = useState(null)
  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value.trim()]))
    if (fields[kind].some(([key]) => required.includes(key) && !data[key])) return setError('Complete the required fields.')
    if (kind !== 'restaurants') data.restaurantId = restaurantId
    if (kind === 'menu') {
      data.categoryId = Number(data.categoryId)
      data.price = Number(data.price)
    }
    setBusy(true)
    setError('')
    try {
      const saved = await services[kind].save(row.id, data)
      if (kind === 'restaurants' && row.id && (data.imageUrl || row.imageUrl) &&
          (saved?.imageUrl ?? '') !== data.imageUrl) {
        setError('The service did not confirm the image change. Restart or update the running Restaurant Service, then try again.')
        return
      }
      toast.success(titles[kind] + ' saved')
      onSaved()
    } catch (failure) { setError(errorMessage(failure, 'Could not save your changes.')) }
    finally { setBusy(false) }
  }
  return <Modal title={(row.id ? 'Edit ' : 'Add ') + titles[kind].toLowerCase()} onClose={() => { if (!busy) onClose() }}>
    <form className="form" onSubmit={submit}>{fields[kind].map(([key, label, type]) => <label key={key}>{label}
      {type === 'textarea' ? <textarea name={key} defaultValue={row[key]} rows={3}/> : type === 'select' ?
        <select name={key} aria-label={label} defaultValue={row[key] ?? ''} required><option value="" disabled>Choose a category</option>{groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}</select> :
        kind === 'restaurants' && key === 'imageUrl' ?
        <input name={key} type="url" defaultValue={row[key]} maxLength={2048} pattern="https?://.+" onBlur={event => setImagePreview(event.target.validity.valid ? event.target.value.trim() : '')} aria-describedby="restaurant-image-help"/> :
        <input name={key} type={type || 'text'} defaultValue={row[key]} required={required.includes(key)} min={type === 'number' ? '.01' : undefined} step={type === 'number' ? '.01' : undefined}/>}
    </label>)}
    {kind === 'restaurants' && <>
      <p id="restaurant-image-help" className="muted">Paste a public image URL starting with https:// or http://. Leave it blank to use the default image.</p>
      {/^https?:\/\//i.test(imagePreview) && (failedPreview === imagePreview
        ? <p className="inline-error" role="status">This URL did not load as an image. Check that it links directly to a public image.</p>
        : <img className="restaurant-image-preview" src={imagePreview} alt="Restaurant image preview" onError={() => setFailedPreview(imagePreview)}/>)}
    </>}
    {error && <p className="inline-error" role="alert">{error}</p>}<button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></form>
  </Modal>
}
function Records({ kind, restaurantId, list, groups = [], reload }) {
  const [edit, setEdit] = useState(null)
  const [remove, setRemove] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [availability, setAvailability] = useState('')
  const [pendingAvailability, setPendingAvailability] = useState(null)
  const filtered = list.filter(row => row.name.toLowerCase().includes(query.trim().toLowerCase()) && (!category || String(row.categoryId) === category) && (!availability || String(row.available) === availability))
  async function deleteRecord() {
    setBusy(true)
    setError('')
    try { await services[kind].remove(remove.id); toast.success(titles[kind] + ' deleted'); setRemove(null); reload() }
    catch (failure) { setError(errorMessage(failure, 'Could not delete this record.')) }
    finally { setBusy(false) }
  }
  async function toggle(row) {
    setBusy(true)
    setPendingAvailability({ id: row.id, value: !row.available })
    try { await menu.availability(row.id, !row.available); toast.success('Availability updated'); reload() }
    catch (failure) { toast.error(errorMessage(failure, 'Could not update availability.')) }
    finally { setPendingAvailability(null); setBusy(false) }
  }
  return <>
    <div className="filters manage-filters"><label className="search"><Search size={18}/><input aria-label="Search records" placeholder="Search by name" value={query} onChange={event => setQuery(event.target.value)}/></label>
      {kind === 'menu' && <>
        <select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{groups.map(group => <option value={group.id} key={group.id}>{group.name}</option>)}</select>
        <select aria-label="Filter by availability" value={availability} onChange={event => setAvailability(event.target.value)}><option value="">All availability</option><option value="true">Available</option><option value="false">Unavailable</option></select>
      </>}
      <button className="button" onClick={() => setEdit({})} disabled={kind === 'menu' && !groups.length}><Plus size={18}/> Add {titles[kind].toLowerCase()}</button>
    </div>
    {kind === 'menu' && !groups.length && <p className="muted">Create a category before adding menu items.</p>}
    {filtered.length ? <div className="record-list panel">{filtered.map(row => <article className="record" key={row.id}>
      {(kind === 'menu' || kind === 'restaurants') && <Photo src={row.imageUrl}/>}
      <div className="record-name"><h3>{row.name}</h3><p>{kind === 'menu' ? [groups.find(group => group.id === row.categoryId)?.name || 'Uncategorized', money(row.price), row.description].filter(Boolean).join(' · ') : [row.location, row.address, row.phone, row.description].filter(Boolean).join(' · ')}</p></div>
      <div className="actions">
        {kind === 'menu' && <label className="check availability"><input type="checkbox" checked={pendingAvailability?.id === row.id ? pendingAvailability.value : row.available} disabled={busy} onChange={() => toggle(row)}/> Available</label>}
        <button className="icon" aria-label={'Edit ' + row.name} onClick={() => setEdit(row)}><Edit3 size={18}/></button>
        <button className="icon delete" aria-label={'Delete ' + row.name} onClick={() => { setError(''); setRemove(row) }}><Trash2 size={18}/></button>
      </div>
    </article>)}</div> : <Empty title={list.length ? 'No matching records' : 'No ' + (kind === 'menu' ? 'menu items' : kind) + ' yet'}/>}
    {edit && <Editor kind={kind} row={edit} groups={groups} restaurantId={restaurantId} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }}/>}
    {remove && <Modal title={'Delete ' + remove.name + '?'} onClose={() => { if (!busy) setRemove(null) }}><p>This will remove the {titles[kind].toLowerCase()}.</p>{error && <p className="inline-error" role="alert">{error}</p>}<div className="actions"><button className="button secondary" disabled={busy} onClick={() => setRemove(null)}>Keep</button><button className="button danger" disabled={busy} onClick={deleteRecord}>{busy ? 'Deleting…' : 'Delete'}</button></div></Modal>}
  </>
}
export function OwnedRestaurants() {
  const resource = useResource(restaurants.owned)
  return <><OwnerHeading title="Restaurants"/><State resource={resource}>{data => <Records kind="restaurants" list={data} reload={resource.reload}/>}</State></>
}
function RestaurantRecords({ id, kind }) {
  const load = useCallback(async signal => {
    const groups = await categories.list(id, signal)
    return kind === 'categories' ? { list: groups, groups } : { list: await menu.list(id, signal), groups }
  }, [id, kind])
  const resource = useResource(load)
  return <State resource={resource}>{data => <Records kind={kind} restaurantId={id} {...data} reload={resource.reload}/>}</State>
}
export function ManagedCatalog({ kind }) {
  return <WithRestaurant title={kind === 'menu' ? 'Menu items' : 'Categories'}>{id => <RestaurantRecords key={id + kind} id={id} kind={kind}/>}</WithRestaurant>
}
