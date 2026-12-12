# StudentMart – React + Node.js + MongoDB

## Run it
1. Make sure MongoDB is running (Compass: connect to `mongodb://localhost:27017`).
2. Backend (port 5002):
   ```
   cd backend
   npm install
   npm run dev
   ```
   First start creates the `studentmart` database and seeds an admin, a demo user and 18 products.
3. Frontend (port 5173):
   ```
   cd frontend
   npm install
   npm run dev
   ```
4. Open http://localhost:5173

| Role  | Email                  | Password   |
|-------|------------------------|------------|
| Admin | admin@studentmart.com  | Admin@123  |
| User  | user@studentmart.com   | User@123   |

## Collections (visible in Compass → `studentmart`)
`users` (profile + saved addresses) · `products` · `carts` (one per user) · `orders` (items, address, status history)

## Lab programs covered
1. Auth – register, login, email/password validation, logout (`/login`, `/register`)
2. Profile – view, edit, change password, photo, saved addresses (`/profile`)
3. Products – grid, add, search by name, filter by category, sort by price, details, responsive (`/`, `/product/:id`)
4. Cart – add/remove/update quantity, summary + total, stored per user in MongoDB (`/cart`)
5. Orders – customer details, delivery address, summary, place order, confirmation, history, status tracking (`/checkout`, `/order-success/:id`, `/orders`, `/orders/:id`)
Admin (`/admin`): stats, update order status, manage products, view users.

To point the frontend at a different API, set `VITE_API_URL` (default `http://localhost:5002`).
