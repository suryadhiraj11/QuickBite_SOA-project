import { api } from './client'
const path = '/restaurants'
const storefrontOwner = import.meta.env.VITE_STOREFRONT_OWNER_EMAIL?.trim().toLowerCase()
const verificationOwner = /^quickbite-(?:owner|ui-restaurant_owner)-\d+@example\.com$/

function visibleInStorefront(restaurant) {
  const owner = restaurant.ownerEmail?.trim().toLowerCase()
  if (storefrontOwner) return owner === storefrontOwner
  return !verificationOwner.test(owner ?? '')
}

export const restaurants = {
  list: async signal => {
    const records = await api.get(path, { signal })
    return records.filter(visibleInStorefront)
  },
  owned: signal => api.get(path + '/my-restaurants', { signal }),
  get: (id, signal) => api.get(path + '/' + id, { signal }),
  save: (id, data) => id ? api.put(path + '/' + id, data) : api.post(path, data),
  remove: id => api.delete(path + '/' + id),
}
