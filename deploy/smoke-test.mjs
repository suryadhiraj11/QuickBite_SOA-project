import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'

if (process.env.QUICKBITE_SMOKE_ALLOW_WRITES !== '1') {
  throw new Error('Set QUICKBITE_SMOKE_ALLOW_WRITES=1 only for a disposable Compose project.')
}

const base = (process.env.QUICKBITE_URL || 'http://127.0.0.1:8088').replace(/\/$/, '')
const run = randomUUID()
const password = randomUUID()
const allowReplicaCheck = process.argv.includes('--replicas')
let operation = 'frontend'

async function request(path, { method = 'GET', token, body, status = 200 } = {}) {
  operation = method + ' ' + path
  const response = await fetch(base + path, {
    method,
    signal: AbortSignal.timeout(15000),
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body && JSON.stringify(body),
  })
  assert.equal(response.status, status, operation)
  return response.headers.get('content-type')?.includes('json') ? response.json() : response.text()
}

const post = (path, body, token, status = 201) => request(path, { method: 'POST', body, token, status })

async function account(role) {
  const email = 'compose-' + role.toLowerCase() + '-' + run + '@example.com'
  await post('/api/auth/register', { name: 'Compose verification', email, password, role })
  const result = await post('/api/auth/login', { email, password }, undefined, 200)
  assert.equal(result.role, role)
  assert.ok(result.token)
  return result.token
}

async function verify() {
  const home = await request('/')
  assert.match(home, /id="root"/)
  assert.equal(await request('/owner/restaurants'), home)
  const asset = home.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(asset)
  assert.ok((await request(asset)).length > 1000)
  await request('/api/restaurants', { status: 401 })
  await request('/api/orders/1/payment-status', { method: 'POST', status: 404 })
  await post('/api/auth/register', {
    name: 'Admin verification', email: 'compose-admin-' + run + '@example.com', password, role: 'ADMIN',
  }, undefined, 403)

  const owner = await account('RESTAURANT_OWNER')
  const customer = await account('CUSTOMER')
  const restaurant = await post('/api/restaurants', { name: 'Compose verification ' + run, location: 'Test' }, owner)
  const restaurantUpdate = await request('/api/restaurants/' + restaurant.id, {
    method: 'PUT',
    token: owner,
    body: { name: restaurant.name, location: 'Test', imageUrl: base + '/food.jpg' },
  })
  assert.equal(restaurantUpdate.imageUrl, base + '/food.jpg')
  const category = await post('/api/restaurants/categories', { restaurantId: restaurant.id, name: 'Meals' }, owner)
  const item = await post('/api/restaurants/menu-items', {
    restaurantId: restaurant.id, categoryId: category.id, name: 'Verification dish', price: 120,
  }, owner)
  const visible = await request('/api/restaurants', { token: customer })
  assert.ok(visible.some(row => row.id === restaurant.id && row.imageUrl === restaurantUpdate.imageUrl))
  const order = await post('/api/orders', {
    restaurantId: restaurant.id,
    deliveryAddress: 'Disposable Compose test',
    items: [{ menuItemId: item.id, quantity: 2 }],
  }, customer)
  assert.equal(order.totalAmount, 240)
  assert.equal(order.status, 'PLACED')
  await request('/api/orders/' + order.id + '/status', {
    token: customer, method: 'PATCH', body: { status: 'ACCEPTED' }, status: 403,
  })
  for (const status of ['ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED']) {
    const update = await request('/api/orders/' + order.id + '/status', {
      token: owner, method: 'PATCH', body: { status },
    })
    assert.equal(update.status, status)
  }
  const delivered = await request('/api/orders/' + order.id, { token: customer })
  assert.equal(delivered.status, 'DELIVERED')
  assert.ok(Array.isArray(await request('/api/notifications/my', { token: customer })))
  const orderInstance = await request('/api/orders/instance', { token: customer })
  assert.equal(orderInstance.service, 'ORDER-SERVICE')
  console.log('PASS SPA deep links, assets, JWT, role restrictions, restaurant image edit, catalogue, Feign order creation, fulfillment and notifications')

  if (allowReplicaCheck) {
    const ids = new Set()
    for (let attempt = 0; attempt < 50 && ids.size < 2; attempt++) {
      const result = await request('/api/restaurants/instance', { token: customer })
      assert.equal(result.service, 'RESTAURANT-SERVICE')
      ids.add(result.instanceId)
      if (ids.size < 2) await wait(1000)
    }
    assert.ok(ids.size >= 2, 'Expected two registered Restaurant Service replicas')
    console.log('PASS gateway distributed requests across ' + ids.size + ' restaurant instances')
  }
}

try {
  await verify()
} catch (error) {
  console.error(operation + ': ' + error.message)
  process.exitCode = 1
}
