import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Guard from './components/Guard.jsx';
import Home from './pages/Home.jsx';
import ListingPage from './pages/ListingPage.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import OrderDone from './pages/OrderDone.jsx';
import MyOrders from './pages/MyOrders.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';
import SellerShell from './pages/seller/SellerShell.jsx';
import SellerHome from './pages/seller/SellerHome.jsx';
import SellerListings from './pages/seller/SellerListings.jsx';
import ListingForm from './pages/seller/ListingForm.jsx';
import SellerOrders from './pages/seller/SellerOrders.jsx';
import BusinessPage from './pages/seller/BusinessPage.jsx';
import AdminShell from './pages/admin/AdminShell.jsx';
import AdminHome from './pages/admin/AdminHome.jsx';
import AdminBusinesses from './pages/admin/AdminBusinesses.jsx';
import AdminUsers from './pages/admin/AdminUsers.jsx';
import AdminListings from './pages/admin/AdminListings.jsx';
import AdminOrders from './pages/admin/AdminOrders.jsx';
import AdminReports from './pages/admin/AdminReports.jsx';

const only = (roles, el) => <Guard roles={roles}>{el}</Guard>;
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="listing/:id" element={<ListingPage />} />
        <Route path="cart" element={<Cart />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="checkout" element={only(['customer'], <Checkout />)} />
        <Route path="orders" element={only(['customer'], <MyOrders />)} />
        <Route path="orders/done/:checkoutId" element={only(['customer'], <OrderDone />)} />
        <Route path="profile" element={<Guard><Profile /></Guard>} />
        <Route path="seller" element={only(['seller_staff'], <SellerShell />)}>
          <Route index element={<SellerHome />} />
          <Route path="listings" element={<SellerListings />} />
          <Route path="new" element={<ListingForm />} />
          <Route path="orders" element={<SellerOrders />} />
          <Route path="business" element={<BusinessPage />} />
        </Route>
        <Route path="admin" element={only(['admin'], <AdminShell />)}>
          <Route index element={<AdminHome />} />
          <Route path="businesses" element={<AdminBusinesses />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="listings" element={<AdminListings />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="reports" element={<AdminReports />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
