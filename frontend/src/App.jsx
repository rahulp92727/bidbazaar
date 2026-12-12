import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext.jsx'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Landing from './pages/Landing.jsx'
import { Login, Register } from './pages/Auth.jsx'

// Heavier / less-visited pages are code-split
const ProductDetails = lazy(() => import('./pages/ProductDetails.jsx'))
const Cart = lazy(() => import('./pages/Cart.jsx'))
const Checkout = lazy(() => import('./pages/Checkout.jsx'))
const OrderSuccess = lazy(() => import('./pages/OrderSuccess.jsx'))
const Orders = lazy(() => import('./pages/Orders.jsx'))
const OrderDetail = lazy(() => import('./pages/OrderDetail.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))
const MyBids = lazy(() => import('./pages/MyBids.jsx'))
const MyListings = lazy(() => import('./pages/MyListings.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))

function ProtectedLayout({ adminOnly = false }) {
  const { user } = useApp()
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/explore" replace />
  return (
    <>
      <Navbar />
      <main className="main">
        <Suspense fallback={<div className="page"><p className="muted center-text">Loading…</p></div>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  )
}

function PublicOnly({ children }) {
  const { user } = useApp()
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/explore'} replace />
  return children
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="app">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
            <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />

            <Route element={<ProtectedLayout />}>
              <Route path="/explore" element={<Home />} />
              <Route path="/product/:id" element={<ProductDetails />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/order-success/:id" element={<OrderSuccess />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
              <Route path="/my-bids" element={<MyBids />} />
              <Route path="/sell" element={<MyListings />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            <Route element={<ProtectedLayout adminOnly />}>
              <Route path="/admin" element={<Admin />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AppProvider>
  )
}
