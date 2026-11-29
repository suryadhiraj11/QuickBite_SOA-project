import { api } from './client'
const path = '/restaurants/menu-items'
export const menu = {
  list: (id, signal) => api.get('/restaurants/' + id + '/menu', { signal }),
  save: (id, data) => id ? api.put(path + '/' + id, data) : api.post(path, data),
  remove: id => api.delete(path + '/' + id),
  availability: (id, available) => api.patch(path + '/' + id + '/availability', null, { params: { available } }),
}
