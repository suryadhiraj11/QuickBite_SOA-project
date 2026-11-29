import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './contexts/Auth'
import { CartProvider } from './contexts/Cart'
import { Guard, OwnerLayout, StoreLayout } from './components/Layout'
import { Empty } from './components/UI'
import { AuthPage } from './pages/AuthPage'
import { Home, Discovery } from './pages/Discovery'
import { Restaurant } from './pages/Restaurant'
import { Checkout } from './pages/Checkout'
import { Profile } from './pages/Profile'
import { CustomerOrders, Tracking } from './pages/CustomerOrders'
import { ManagedCatalog, OwnedRestaurants } from './pages/owner/Management'
import { OwnerOrders } from './pages/owner/Orders'
import './styles.css'

const Dashboard = lazy(() => import('./pages/owner/Dashboard').then(module => ({ default: module.Dashboard })))

function Account() {
  const { session } = useAuth()
  return <section className="container section"><h1>Your account</h1><p>{session.email}</p><p className="muted">Administrator account. Customer and restaurant owner tools are available to their respective account types.</p></section>
}
function App() {
  return <BrowserRouter><AuthProvider><CartProvider><Routes>
    <Route element={<StoreLayout/>}>
      <Route index element={<Home/>}/>
      <Route path="login" element={<AuthPage key="login"/>}/>
      <Route path="register" element={<AuthPage key="register" register/>}/>
      <Route element={<Guard role="ADMIN"/>}><Route path="account" element={<Account/>}/></Route>
      <Route element={<Guard role="CUSTOMER"/>}>
        <Route path="profile" element={<Profile storefront/>}/>
        <Route path="restaurants" element={<Discovery/>}/>
        <Route path="restaurants/:id" element={<Restaurant/>}/>
        <Route path="cart" element={<Checkout key="cart"/>}/>
        <Route path="checkout" element={<Checkout key="checkout" checkout/>}/>
        <Route path="orders" element={<CustomerOrders/>}/>
        <Route path="orders/:id" element={<Tracking/>}/>
      </Route>
      <Route path="*" element={<div className="container section"><Empty title="Page not found"><Link to="/" className="button">Go home</Link></Empty></div>}/>
    </Route>
    <Route element={<Guard role="RESTAURANT_OWNER"/>}><Route path="owner" element={<OwnerLayout/>}>
      <Route index element={<Suspense fallback={<div className="skeleton" aria-label="Loading overview"/>}><Dashboard/></Suspense>}/>
      <Route path="restaurants" element={<OwnedRestaurants/>}/>
      <Route path="categories" element={<ManagedCatalog kind="categories"/>}/>
      <Route path="menu" element={<ManagedCatalog kind="menu"/>}/>
      <Route path="orders" element={<OwnerOrders/>}/>
      <Route path="profile" element={<Profile/>}/>
    </Route></Route>
  </Routes><Toaster position="bottom-right"/></CartProvider></AuthProvider></BrowserRouter>
}

createRoot(document.getElementById('root')).render(<StrictMode><App/></StrictMode>)
