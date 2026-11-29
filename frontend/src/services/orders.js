import { api } from './client'
const path = '/orders'
export const orders = {
  create: data => api.post(path, data),
  mine: signal => api.get(path + '/my-orders', { signal }),
  get: (id, signal) => api.get(path + '/' + id, { signal }),
  restaurant: (id, signal) => api.get(path + '/restaurant/' + id, { signal }),
  status: (id, status) => api.patch(path + '/' + id + '/status', { status }),
}
