# BidBazaar – Bid. Win. Own it.
Full-stack auction + e-commerce marketplace (React, Node.js/Express, MongoDB).

## Run
1. Start MongoDB (Compass → `mongodb://localhost:27017`).
2. Backend (port 5003):  `cd backend && npm install && npm run dev`
3. Frontend (port 5173): `cd frontend && npm install && npm run dev`
4. Open http://localhost:5173

First start creates the `bidbazaar` database with demo users, 17 listings and sample bids.
`npm run seed` (in backend) resets products/bids/carts with fresh auction timers.

| Role   | Email                 | Password   |
|--------|-----------------------|------------|
| Admin  | admin@bidbazaar.com   | Admin@123  |
| User   | user@bidbazaar.com    | User@123   |
| Seller | seller@bidbazaar.com  | Seller@123 |
| User 2 | priya@bidbazaar.com   | Priya@123  |

## Required modules → where they live
1. Authentication: register / login / logout, JWT (`jsonwebtoken`), bcrypt (`bcryptjs`), validation – `backend/Routes/authroutes.js`, `frontend/src/pages/Auth.jsx`
2. Profile: view, edit, change password, upload picture (multer) – `Routes/profileRoutes.js`, `pages/Profile.jsx`
3. Products: add / update / delete / view, categories, up to 5 images each – `Routes/productRoutes.js`, `components/ProductForm.jsx`
4. Search, filter & sort: name search, category filter, price low→high / high→low (+ ending soon, most bids) – `pages/Home.jsx`
5. Cart: add / remove / update quantity / total / per-user storage in MongoDB – `Routes/cartRoutes.js`, `pages/Cart.jsx`
6. Orders: checkout, customer details, address, summary, place order, history, tracking – `Routes/orderRoutes.js`, `pages/Checkout.jsx`, `Orders.jsx`, `OrderDetail.jsx`
7. Admin panel: admin login, manage users (role / block / delete), manage products, all orders, update status – `Routes/adminRoutes.js`, `pages/Admin.jsx`

## What makes it unique: live auctions
- Any user can list an item as **Fixed price** or **Auction** (5-minute demo duration included).
- Bids are validated atomically on the server (minimum increment, no self-bidding, closed auctions rejected).
- A bid in the last 2 minutes extends the auction by 2 minutes (anti-sniping).
- When the timer ends the server (sweeper every 10 s) closes the auction and puts the item in the winner's cart at the winning price, locked to qty 1, payable within 48 hours.
- Live countdowns, bid history, "My Bids" (Winning / Outbid / Won / Lost).

## Collections (Compass → bidbazaar)
users · products · bids · carts · orders

## Latest changes
- `/` is a public animated landing page (live auction card, marquee, bento features, live stats from `GET /api/public/landing`); the marketplace is at `/explore`.
- Password rule: at least 4 characters – digits only, letters only or mixed are all accepted (stored as bcrypt hash).
- Admin → **Database** tab: read-only live view of the MongoDB collections (same data as Compass).
- My listings → **Sales** tab: seller's earnings and sold items (`GET /api/orders/sales`).
- Maps: not used. Delivery address is a typed form (house, street, city, state, PIN) as the module list requires; no API key needed.
