import { api } from './client'
const path = '/restaurants/categories'
export const categories = {
  list: (id, signal) => api.get('/restaurants/' + id + '/categories', { signal }),
  save: (id, data) => id ? api.put(path + '/' + id, data) : api.post(path, data),
  remove: id => api.delete(path + '/' + id),
}
