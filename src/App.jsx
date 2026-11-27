import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabaseClient'

const starterProducts = [
  { id: 1, name: 'Fresh Tomato', category: 'Vegetables', unit: '500 g', price: 30, emoji: '🍅', image: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=500' },
  { id: 2, name: 'Potato', category: 'Vegetables', unit: '1 kg', price: 25, emoji: '🥔', image: '' },
  { id: 3, name: 'Amul Milk', category: 'Dairy', unit: '500 ml', price: 34, emoji: '🥛', image: '' },
  { id: 4, name: 'Banana', category: 'Fruits', unit: '6 pcs', price: 40, emoji: '🍌', image: '' },
  { id: 5, name: 'Onion', category: 'Vegetables', unit: '1 kg', price: 35, emoji: '🧅', image: '' },
  { id: 6, name: 'Bread', category: 'Grocery', unit: '1 pack', price: 40, emoji: '🍞', image: '' },
  { id: 7, name: 'Eggs', category: 'Dairy', unit: '6 pcs', price: 72, emoji: '🥚', image: '' },
  { id: 8, name: 'Atta', category: 'Grocery', unit: '5 kg', price: 240, emoji: '🌾', image: '' },
]
const categories = ['All', 'Vegetables', 'Fruits', 'Dairy', 'Grocery']
const readLocal = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback } catch { return fallback } }

export default function App() {
  const [products, setProducts] = useState(() => readLocal('apnacart-products-v1', starterProducts))
  const [orders, setOrders] = useState(() => readLocal('apnacart-orders-v1', []))
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState({})
  const [page, setPage] = useState('home')
  const [customer, setCustomer] = useState({ name: '', phone: '', address: '' })
  const [trackOrderId, setTrackOrderId] = useState('')
  const [trackPhone, setTrackPhone] = useState('')
  const [trackedOrder, setTrackedOrder] = useState(null)
  const [myOrders, setMyOrders] = useState([])
  const [lastOrder, setLastOrder] = useState(null)
  const [adminForm, setAdminForm] = useState({ name: '', category: 'Vegetables', unit: '', price: '', emoji: '🛒', image: '' })
  const [uploadingImage, setUploadingImage] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
const [isAdmin, setIsAdmin] = useState(false)
const [loginForm, setLoginForm] = useState({ email: '', password: '' })
const [profile, setProfile] = useState({
  full_name: '',
  phone: '',
  address: ''
})

const [profileLoading, setProfileLoading] = useState(false)



const [authMode, setAuthMode] = useState('login')
useEffect(() => {
  if (session?.user?.id) {
    loadCustomerProfile()
  } else {
    setProfile({
      full_name: '',
      phone: '',
      address: ''
    })
  }
}, [session])
useEffect(() => {
  supabase.auth.getSession().then(({ data }) => {
    setSession(data.session)
    setAuthLoading(false)
  })

  const { data: listener } = supabase.auth.onAuthStateChange(
    (_event, session) => {
      setSession(session)
      setAuthLoading(false)
    }
  )

  return () => listener.subscription.unsubscribe()
}, [])
useEffect(() => {
  async function loadProducts() {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('id', { ascending: true })

    if (error) {
      console.log('Products Load Error:', error.message)
      return
    }

    const formattedProducts = data.map(p => ({
      ...p,
      image: p.image_url || ''
    }))

    setProducts(formattedProducts)
  }

  loadProducts()
}, [])

useEffect(() => {
  if (!isAdmin) return

  async function loadOrders() {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.log('Orders Load Error:', error.message)
      return
    }

    const formattedOrders = data.map(o => ({
      ...o,
      createdAt: o.time || o.created_at,
      items: o.items || [],
      customer: o.customer || { name: 'Unknown' }
    }))

    setOrders(formattedOrders)
  }

  loadOrders()
}, [isAdmin])
  const saveProducts = (next) => {
  setProducts(next)
  localStorage.setItem('apnacart-products-v1', JSON.stringify(next))
}
const saveOrders = (next) => {
  setOrders(next)
  localStorage.setItem('apnacart-orders-v1', JSON.stringify(next))
}
  const filtered = products.filter(p => (category === 'All' || p.category === category) && p.name.toLowerCase().includes(search.toLowerCase()))
  const cartItems = useMemo(() => products.filter(p => Number(cart[p.id]) > 0).map(p => ({ ...p, qty: Number(cart[p.id]) })), [products, cart])
  const count = cartItems.reduce((s, p) => s + p.qty, 0)
  const subtotal = cartItems.reduce((s, p) => s + p.price * p.qty, 0)
  const delivery = 0
  const total = subtotal + delivery
  const changeQty = (id, delta) => setCart(prev => { const q = Math.max(0, (Number(prev[id]) || 0) + delta); const next = { ...prev }; if (q === 0) delete next[id]; else next[id] = q; return next })
  const go = (newPage) => { setPage(newPage); window.scrollTo({ top: 0, behavior: 'smooth' }) }
const customerSignUp = async (e) => {
  e.preventDefault()

  if (!loginForm.email.trim() || !loginForm.password) {
    alert('Please enter email and password.')
    return
  }

  if (loginForm.password.length < 8) {
    alert('Password must be at least 8 characters.')
    return
  }

  const { data, error } = await supabase.auth.signUp({
    email: loginForm.email.trim(),
    password: loginForm.password
  })

  if (error) {
    alert('Signup Failed: ' + error.message)
    return
  }

  setLoginForm({ email: '', password: '' })

  if (data.session) {
    alert('Account created successfully!')
  } else {
    alert('Account created! Please verify your email, then login.')
  }
}


const loadCustomerProfile = async () => {
  if (!session?.user?.id) return

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', session.user.id)
    .maybeSingle()

  if (error) {
    alert('Profile Load Error: ' + error.message)
    return
  }

  if (data) {
    setProfile({
      full_name: data.full_name || '',
      phone: data.phone || '',
      address: data.address || ''
    })
  }
}

const saveCustomerProfile = async (e) => {
  e.preventDefault()

  if (!session?.user?.id) {
    alert('Please login first.')
    return
  }

  setProfileLoading(true)

  const { error } = await supabase
    .from('profiles')
    .upsert({
      user_id: session.user.id,
      full_name: profile.full_name,
      phone: profile.phone,
      address: profile.address,
      updated_at: new Date().toISOString()
    })

  setProfileLoading(false)

  if (error) {
    alert('Profile Save Error: ' + error.message)
    return
  }

  alert('Profile saved successfully!')
}

const customerLogin = async (e) => {
  e.preventDefault()

  const { error } = await supabase.auth.signInWithPassword({
    email: loginForm.email.trim(),
    password: loginForm.password
  })

  if (error) {
    alert('Login Failed: ' + error.message)
    return
  }

  setLoginForm({ email: '', password: '' })
  alert('Login successful! Welcome to ApnaCart.')
  go('home')
}

  const adminLogin = async (e) => {
  e.preventDefault()

  const { data, error } = await supabase.auth.signInWithPassword({
    email: loginForm.email,
    password: loginForm.password
  })

  if (error) {
    alert('Login Failed: ' + error.message)
    return
  }

  const { data: adminData, error: adminError } = await supabase
    .from('admin_users')
    .select('role')
    .eq('user_id', data.user.id)
    .single()

  if (adminError || !adminData || adminData.role !== 'admin') {
  const reason = adminError?.message || `Role received: ${adminData?.role ?? 'no row'}`
  await supabase.auth.signOut()
  alert('Admin check failed: ' + reason)
  return
}

  setSession(data.session)
  setIsAdmin(true)
  setLoginForm({ email: '', password: '' })
  go('admin')
}
const adminLogout = async () => {
  await supabase.auth.signOut()
  setSession(null)
  setIsAdmin(false)
  go('home')
}
const sendOrderWhatsApp = () => {
  if (!lastOrder) return

  const message = `
New ApnaCart Order 🛒

Order ID: ${lastOrder.id}
Customer: ${lastOrder.customer.name}
Mobile: ${lastOrder.customer.phone}
Address: ${lastOrder.customer.address}

Items:
${lastOrder.items.map(i => `${i.name} x ${i.qty} = ₹${i.price * i.qty}`).join('\n')}

Total: ₹${lastOrder.total}
Status: ${lastOrder.status}
`

  const url = `https://wa.me/918095783205?text=${encodeURIComponent(message)}`

  window.open(url, '_blank')
}
const loadMyOrders = async () => {
    if (!session?.user?.id) {
    alert('Please login first to view your orders.')
    go('login')
    return
  }
  if (!trackPhone.trim()) {
    alert('Please enter your Mobile Number.')
    return
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false })

  if (error) {
    alert('Order history failed: ' + error.message)
    return
  }

  setMyOrders(data || [])
}
const findMyOrder = async () => {
  if (!trackOrderId.trim() || !trackPhone.trim()) {
    alert('Please enter Order ID and Mobile Number.')
    return
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', trackOrderId.trim())
    .limit(1)
    .maybeSingle()

  if (error) {
    alert('Order search failed: ' + error.message)
    return
  }

  if (!data || data.customer?.phone !== trackPhone.trim()) {
    alert('Order not found. Please check your details.')
    return
  }

  setTrackedOrder(data)
}

const goToCheckout = () => {
  setCustomer(prev => ({
    ...prev,
    name: profile.full_name || prev.name,
    phone: profile.phone || prev.phone,
    address: profile.address || prev.address
  }))

  go('checkout')
}

const placeOrder = async () => {
    if (!session?.user?.id) {
    alert('Please login before placing an order.')
    go('login')
    return
  }
  const sendOrderWhatsApp = () => {
  if (!lastOrder) return

  const message = `
New ApnaCart Order 🛒

Order ID: ${lastOrder.id}
Customer: ${lastOrder.customer.name}
Mobile: ${lastOrder.customer.phone}
Address: ${lastOrder.customer.address}

Items:
${lastOrder.items.map(i => `${i.name} x ${i.qty} = ₹${i.price * i.qty}`).join('\n')}

Total: ₹${lastOrder.total}
Status: ${lastOrder.status}
`

  const url = `https://wa.me/918095783205?text=${encodeURIComponent(message)}`

  window.open(url, '_blank')
}
  if (!customer.name.trim() || !customer.phone.trim() || !customer.address.trim()) {
    alert('Please fill your name, phone and address.')
    return
  }
if (subtotal < 99) {
  alert(`Minimum order ₹99 hai. Aapke cart ka subtotal ₹${subtotal} hai.`)
  go('cart')
  return
}
  const createdAt = new Date().toLocaleString()

  const order = {
    id: String(Date.now()),
    user_id: session?.user?.id || null,
    customer: { ...customer },
    items: cartItems,
    subtotal,
    delivery,
    total,
    time: createdAt,
    createdAt,
    status: 'Pending'
  }

  const { error } = await supabase
    .from('orders')
    .insert([{
      id: order.id,
      customer: order.customer,
      user_id: order.user_id,
      items: order.items,
      subtotal: order.subtotal,
      delivery: order.delivery,
      total: order.total,
      time: order.time,
      status: order.status
    }])

  if (error) {
    alert('Order Save Error: ' + error.message)
    return
  }

  const next = [order, ...orders]
  saveOrders(next)
  setLastOrder(order)
  setCart({})
  go('success')
}
  const resetAdminForm = () => { setAdminForm({ name: '', category: 'Vegetables', unit: '', price: '', emoji: '🛒', image: '' }); setEditingId(null) }
 const handleProductImageUpload = async (e) => {
  const file = e.target.files[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    alert('Please select an image file.')
    return
  }

  setUploadingImage(true)

  const fileExt = file.name.split('.').pop()
  const fileName = `${Date.now()}.${fileExt}`

  const { error } = await supabase.storage
    .from('product-images')
    .upload(fileName, file)

  setUploadingImage(false)

  if (error) {
    alert('Image upload failed: ' + error.message)
    return
  }

  const { data } = supabase.storage
    .from('product-images')
    .getPublicUrl(fileName)

  setAdminForm(prev => ({
    ...prev,
    image: data.publicUrl
  }))

  alert('Product image uploaded successfully!')
}
  const saveProduct = async (e) => {
  e.preventDefault()

  if (!adminForm.name.trim() || !adminForm.unit.trim() || Number(adminForm.price) <= 0) {
    alert('Product name, unit and valid price enter karein.')
    return
  }

  const productData = {
    name: adminForm.name.trim(),
    category: adminForm.category,
    unit: adminForm.unit,
    price: Number(adminForm.price),
    emoji: adminForm.emoji || '🛒',
    image_url: adminForm.image || null,
    stock: 0
  }

  let result

  if (editingId) {
    result = await supabase
      .from('products')
      .update(productData)
      .eq('id', editingId)
      .select()
      .single()
  } else {
    result = await supabase
      .from('products')
      .insert([{ id: Date.now(), ...productData }])
      .select()
      .single()
  }

  if (result.error) {
    alert('Supabase Error: ' + result.error.message)
    return
  }

  const savedProduct = {
    ...result.data,
    image: result.data.image_url || ''
  }

  if (editingId) {
    saveProducts(products.map(p =>
      p.id === editingId ? savedProduct : p
    ))
  } else {
    saveProducts([savedProduct, ...products])
  }

  resetAdminForm()
  alert('Product Supabase mein save ho gaya!')
}
  const editProduct = (p) => { setAdminForm({ name: p.name, category: p.category, unit: p.unit, price: String(p.price), emoji: p.emoji || '🛒', image: p.image || '' }); setEditingId(p.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }
 const deleteProduct = async (id) => {
  if (!confirm('Is product ko delete karein?')) return

  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', id)

  if (error) {
    alert('Delete Error: ' + error.message)
    return
  }

  saveProducts(products.filter(p => p.id !== id))
  alert('Product deleted successfully!')
}
const updateOrder = async (id, status) => {
  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', String(id))

  if (error) {
    alert('Order Update Error: ' + error.message)
    return
  }

  const next = orders.map(o =>
    String(o.id) === String(id) ? { ...o, status } : o
  )

  saveOrders(next)
}

  return <div className="app-shell">
    <header className="topbar"><button className="brand" onClick={() => go('home')}><span className="brand-icon">🛒</span><span>Apna<span className="brand-green">Cart</span><small>Freshness at your doorstep</small></span></button><nav><button onClick={() => go('home')}>Home</button><button onClick={() => go('admin')}>Admin</button><button className="cart-nav" onClick={() => go('cart')}>🛍️ Cart <b>{count}</b></button></nav></header>
    {session ? (
  <>
    <span>👤 {session.user.email}</span>
    <button onClick={() => go('profile')}>My Profile</button>
    <button onClick={adminLogout}>Logout</button>
  </>
) : (
  <button onClick={() => go('login')}>Login / Signup</button>
)}
    {page === 'home' && <>
      <section className="hero"><div><span className="eyebrow">FRESH • FAST • LOCAL</span><h1>Groceries made<br/><span>simple & fresh.</span></h1><p>Everyday essentials delivered right to your door.</p><button className="primary" onClick={() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })}>Shop groceries ↓</button></div><div className="hero-art"><span>🥬</span><span>🍅</span><span>🥕</span><span>🍌</span><span>🥑</span></div></section>
     <section className="track-order-section">
  <h2>Track Your Order 📦</h2>
  <p>Check your order status anytime.</p>
  <button className="primary" onClick={() => go('track')}>
    Track My Order
  </button>
</section>
     <section className="benefits"><div>🌱 <span><b>Fresh picks</b><small>Quality everyday</small></span></div><div>🚚 <span><b>Quick delivery</b><small>At your doorstep</small></span></div><div>💚 <span><b>Easy shopping</b><small>Simple & convenient</small></span></div></section>
      <section id="products" className="shop-section"><div className="section-heading"><div><span className="eyebrow">OUR STORE</span><h2>Shop essentials</h2></div><input className="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products... 🔎" /></div><div className="category-row">{categories.map(c => <button key={c} className={category === c ? 'category active' : 'category'} onClick={() => setCategory(c)}>{c}</button>)}</div>
      <div className="product-grid">{filtered.map(p => <article className="product-card" key={p.id}><div className="product-image">{p.image ? <img src={p.image} alt={p.name} onError={e => { e.currentTarget.style.display='none'; e.currentTarget.nextElementSibling.style.display='flex' }} /> : null}<span className="emoji-fallback" style={{ display: p.image ? 'none' : 'flex' }}>{p.emoji || '🛒'}</span></div><div className="product-info"><small>{p.category}</small><h3>{p.name}</h3><p className="unit">{p.unit}</p><div className="product-bottom"><strong>₹{p.price}</strong>{cart[p.id] ? <div className="qty-control"><button onClick={() => changeQty(p.id, -1)}>−</button><b>{cart[p.id]}</b><button onClick={() => changeQty(p.id, 1)}>+</button></div> : <button className="add-btn" onClick={() => changeQty(p.id, 1)}>+ Add</button>}</div></div></article>)}</div>{filtered.length === 0 && <div className="empty">No products found. Try another search.</div>}</section>
      <footer><strong>ApnaCart 🛒</strong><span>Freshness at your doorstep.</span></footer>
    </>}
    {page === 'cart' && <main className="page-content"><button className="back" onClick={() => go('home')}>← Continue shopping</button><h1>Your Cart</h1>{cartItems.length ? <div className="cart-layout"><div className="cart-list">{cartItems.map(p => <div className="cart-row" key={p.id}><div className="cart-thumb">{p.image ? <img src={p.image} alt={p.name}/> : p.emoji}</div><div className="cart-detail"><b>{p.name}</b><small>{p.unit}</small><strong>₹{p.price} each</strong></div><div className="qty-control"><button onClick={() => changeQty(p.id,-1)}>−</button><b>{p.qty}</b><button onClick={() => changeQty(p.id,1)}>+</button></div></div>)}</div><aside className="summary"><h2>Order summary</h2><p>Subtotal <b>₹{subtotal}</b></p><p>Delivery <b>₹{delivery}</b></p><hr/><p className="total-line">Total <b>₹{total}</b></p>{subtotal < 99 && (
  <p className="hint">
    Minimum order ₹99 hai. Checkout ke liye ₹{99 - subtotal} aur add karein.
  </p>
)}

<button
  className="primary full"
  disabled={subtotal < 99}
  onClick={goToCheckout}
>
  Proceed to checkout
</button></aside></div> : <div className="empty">Your cart is empty. <button onClick={() => go('home')}>Start shopping</button></div>}</main>}
    {page === 'checkout' && <main className="page-content narrow"><button className="back" onClick={() => go('cart')}>← Back to cart</button><h1>Checkout</h1><div className="checkout-card"><h2>Delivery details</h2><label>Full name<input value={customer.name} onChange={e => setCustomer({...customer,name:e.target.value})} placeholder="Your name"/></label><label>Phone number<input value={customer.phone} onChange={e => setCustomer({...customer,phone:e.target.value})} placeholder="Mobile number" inputMode="tel"/></label><label>Delivery address<textarea value={customer.address} onChange={e => setCustomer({...customer,address:e.target.value})} placeholder="House, street, area..." rows={3}/></label><h2>Payment</h2><div className="cod">💵 Cash on Delivery (COD)</div><div className="summary mini-summary"><p>Subtotal <b>₹{subtotal}</b></p><p>Delivery <b>₹{delivery}</b></p><p className="total-line">Total <b>₹{total}</b></p></div><button className="primary full" disabled={!cartItems.length} onClick={placeOrder}>Place order • ₹{total}</button></div></main>}
   {page === 'track' && (
  <main className="page-content narrow">
    <button className="back" onClick={() => go('home')}>
      ← Back to Store
    </button>

    <section className="checkout-card">
      <h1>Track Your Order 📦</h1>
      <p>Enter your order details to check status.</p>

      <label>
        Order ID
        <input
          value={trackOrderId}
          onChange={e => setTrackOrderId(e.target.value)}
          placeholder="Enter Order ID"
        />
      </label>

      <label>
        Mobile Number
        <input
          value={trackPhone}
          onChange={e => setTrackPhone(e.target.value)}
          placeholder="Enter Mobile Number"
        />
      </label>

      <button className="primary full" onClick={findMyOrder}>
        Track Order
      </button>
      <button className="secondary full" onClick={loadMyOrders}>
  My Order History 📦
</button>

{myOrders.length > 0 && (
  <div className="checkout-card">
    <h2>My Previous Orders 📦</h2>

    {myOrders.map(order => (
      <div className="order-row" key={order.id}>
        <div>
          <b>Order #{order.id}</b>
          <p>Status: {order.status}</p>
          <p>Total: ₹{order.total}</p>
          <small>{order.createdAt}</small>
        </div>
      </div>
    ))}
  </div>
)}

      {trackedOrder && (
  <div className="checkout-card">
    <h2>Order Status 📦</h2>
  
<div className="order-timeline"
  style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    gap: '5px'
  }}
>
  <div
    className="timeline-step active"
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      flex: '0 0 auto',
      textAlign: 'center'
    }}
  >
    <span>1</span>
    <b>Order Placed</b>
  </div>

  <div style={{
    height: '4px',
    minWidth: '15px',
    flex: '1',
    backgroundColor: '#16834a'
  }}></div>

  <div
    className={['Confirmed', 'Delivered'].includes(trackedOrder.status) ? 'timeline-step active' : 'timeline-step'}
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      flex: '0 0 auto',
      textAlign: 'center'
    }}
  >
    <span>2</span>
    <b>Confirmed</b>
  </div>

  <div style={{
    height: '4px',
    minWidth: '15px',
    flex: '1',
    backgroundColor: ['Confirmed', 'Delivered'].includes(trackedOrder.status) ? '#16834a' : '#ddd'
  }}></div>

  <div
    className={trackedOrder.status === 'Delivered' ? 'timeline-step active' : 'timeline-step'}
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      flex: '0 0 auto',
      textAlign: 'center'
    }}
  >
    <span>3</span>
    <b>Delivered</b>
  
</div>

</div>
<p>Order ID: <b>{trackedOrder.id}</b></p>
    <h3 className="status pending">
      {trackedOrder.status}
    </h3>

    <p>
      {trackedOrder.status === 'Pending' && '🟡 We have received your order.'}
      {trackedOrder.status === 'Confirmed' && '🔵 Your order has been confirmed.'}
      {trackedOrder.status === 'Delivered' && '🟢 Your order has been delivered.'}
    </p>
  </div>
)}
    </section>
  </main>
)}
    {page === 'success' && <main className="page-content narrow success"><div className="success-icon">✓</div><h1>Order placed!</h1><p>Thank you for shopping with ApnaCart.</p>{lastOrder && <div className="checkout-card"><b>Order #{String(lastOrder.id).slice(-6)}</b><p>Order total <strong>₹{lastOrder.total}</strong></p><p>Status <span className="status pending">Pending</span></p><small>We have received your order.</small></div>}<button className="primary full" onClick={sendOrderWhatsApp}>
  Send Orde on WhatsApp 📲
</button>
<button className="primary" onClick={() => go('home')}>
  Continue shopping
</button></main>}
{page === 'login' && (
  <main className="page-content narrow">
    <button className="back" onClick={() => go('home')}>
      ← Back to store
    </button>

    <section className="checkout-card">
      <h2>{authMode === 'login' ? 'Customer Login' : 'Create Account'}</h2>

      <form onSubmit={authMode === 'login' ? customerLogin : customerSignUp}>
        <label>
          Email
          <input
            type="email"
            placeholder="Enter your email"
            value={loginForm.email}
            onChange={e => setLoginForm({ ...loginForm, email: e.target.value })}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            placeholder="Minimum 8 characters"
            value={loginForm.password}
            onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
            minLength={8}
            required
          />
        </label>

        <button className="primary full" type="submit">
          {authMode === 'login' ? 'Login' : 'Sign Up'}
        </button>
      </form>

      <p>
        {authMode === 'login'
          ? "Don't have an account?"
          : 'Already have an account?'}
      </p>

      <button
        className="secondary full"
        onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
      >
        {authMode === 'login' ? 'Create New Account' : 'Login Instead'}
      </button>
    </section>
  </main>
)}
   {page === 'admin' && !isAdmin && <main className="page-content narrow">
  <button className="back" onClick={() => go('home')}>← Back to store</button>
  <section className="checkout-card">
    <h2>Admin Login</h2>
    <form onSubmit={adminLogin}>
      <label>
        Email
        <input
          type="email"
          placeholder="Admin Email"
          value={loginForm.email}
          onChange={e => setLoginForm({ ...loginForm, email: e.target.value })}
          required
        />
      </label>
      <label>
        Password
        <input
          type="password"
          placeholder="Admin Password"
          value={loginForm.password}
          onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
          required
        />
      </label>
      <button className="primary full" type="submit">Login</button>
    </form>
  </section>
</main>}
{page === 'profile' && (
  <main className="page-content narrow">
    <button className="back" onClick={() => go('home')}>
      ← Back to Store
    </button>

    <section className="checkout-card">
      <h2>My Profile</h2>

      <form onSubmit={saveCustomerProfile}>
        <label>
          Full Name
          <input
            type="text"
            placeholder="Enter your name"
            value={profile.full_name}
            onChange={e => setProfile({
              ...profile,
              full_name: e.target.value
            })}
            required
          />
        </label>

        <label>
          Mobile Number
          <input
            type="tel"
            placeholder="Enter mobile number"
            value={profile.phone}
            onChange={e => setProfile({
              ...profile,
              phone: e.target.value
            })}
            required
          />
        </label>

        <label>
          Delivery Address
          <textarea
            placeholder="Enter your full address"
            value={profile.address}
            onChange={e => setProfile({
              ...profile,
              address: e.target.value
            })}
            required
          />
        </label>

        <button className="primary full" type="submit" disabled={profileLoading}>
          {profileLoading ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </section>
  </main>
)}
 {page === 'admin' && isAdmin && (
  <main className="page-content">
    <button className="back" onClick={() => go('home')}>
      ← Back to store
    </button>

    <h1>Admin dashboard</h1>

    <button className="secondary" onClick={adminLogout}>
      Logout
    </button>

    <div className="stats">
      <div>
        <small>Total orders</small>
        <b>{orders.length}</b>
      </div>
      <div>
        <small>Delivered sales</small>
        <b>₹{orders.filter(o => o.status === 'Delivered').reduce((s, o) => s + Number(o.total || 0), 0)}</b>
      </div>
      <div>
        <small>Products</small>
        <b>{products.length}</b>
      </div>
    </div>

    <div className="admin-layout">
      <section className="checkout-card">
        <h2>{editingId ? 'Edit product' : 'Add product'}</h2>

        <form className="admin-form" onSubmit={saveProduct}>
          <label>
            Product name
            <input
              value={adminForm.name}
              onChange={e => setAdminForm({...adminForm, name: e.target.value})}
              placeholder="e.g. Apples"
              required
            />
          </label>

          <div className="form-row">
            <label>
              Category
              <select
                value={adminForm.category}
                onChange={e => setAdminForm({...adminForm, category: e.target.value})}
              >
                {categories.filter(c => c !== 'All').map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>

            <label>
              Unit
              <input
                value={adminForm.unit}
                onChange={e => setAdminForm({...adminForm, unit: e.target.value})}
                placeholder="1 kg / 1 pack"
                required
              />
            </label>
          </div>

          <div className="form-row">
            <label>
              Price (₹)
              <input
                type="number"
                min="1"
                value={adminForm.price}
                onChange={e => setAdminForm({...adminForm, price: e.target.value})}
                required
              />
            </label>

            <label>
              Emoji fallback
              <input
                value={adminForm.emoji}
                onChange={e => setAdminForm({...adminForm, emoji: e.target.value})}
              />
            </label>
          </div>

          <label>
  Upload product image
  <input
    type="file"
    accept="image/*"
    onChange={handleProductImageUpload}
  />
</label>

{uploadingImage && <small>Uploading image...</small>}

{adminForm.image && (
  <div className="admin-thumb">
    <img src={adminForm.image} alt="Product preview" />
  </div>
)}
          

          <div className="form-row">
            <button className="primary" type="submit">
              {editingId ? 'Save changes' : 'Add product'}
            </button>

            {editingId && (
              <button className="secondary" type="button" onClick={resetAdminForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="checkout-card">
        <h2>Products ({products.length})</h2>

        <div className="admin-products">
          {products.map(p => (
            <div className="admin-product" key={p.id}>
              <div className="admin-thumb">
                {p.image ? <img src={p.image} alt="" /> : p.emoji}
              </div>

              <div className="admin-product-text">
                <b>{p.name}</b>
                <small>{p.category} • {p.unit}</small>
                <strong>₹{p.price}</strong>
              </div>

              <div className="admin-actions">
                <button onClick={() => editProduct(p)}>Edit</button>
                <button className="delete" onClick={() => deleteProduct(p.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>

    <section className="checkout-card orders-card">
      <h2>Recent orders</h2>

      {orders.length ? orders.map(o => (
        <div className="order-row" key={o.id}>
          <div>
            <b>{o.customer.name}</b>
            <small>Order ID: {o.id}</small>
            <small>📞 Mobile: {o.customer.phone}</small>
            <small>📍 Address: {o.customer.address}</small>
            <small>
              {o.createdAt} • {o.items.map(i => `${i.name} ×${i.qty}`).join(', ')}
            </small>
            <strong>₹{o.total}</strong>
          </div>

          <div className="order-controls">
            <span className={`status ${o.status.toLowerCase()}`}>
              {o.status}
            </span>

            {o.status === 'Pending' && (
              <button onClick={() => updateOrder(o.id, 'Confirmed')}>
                Confirm
              </button>
            )}

            {o.status === 'Confirmed' && (
              <button onClick={() => updateOrder(o.id, 'Delivered')}>
                Mark delivered
              </button>
            )}
          </div>
        </div>
      )) : (
        <p className="empty small-empty">No orders yet.</p>
      )}
    </section>
  </main>
)}  </div>
}