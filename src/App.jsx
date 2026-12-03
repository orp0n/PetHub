import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import RequireAuth from './components/RequireAuth';
import Toast from './components/Toast';
import { PetHubProvider } from './context/PetHubContext';

import AdminPage from './pages/AdminPage';
import AdoptPage from './pages/AdoptPage';
import AiChatPage from './pages/AiChatPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import DashboardPage from './pages/DashboardPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import MyRequestsPage from './pages/MyRequestsPage';
import NotificationsPage from './pages/NotificationsPage';
import OrdersPage from './pages/OrdersPage';
import PetDetailsPage from './pages/PetDetailsPage';
import PostPetPage from './pages/PostPetPage';
import ProductPage from './pages/ProductPage';
import ProfilePage from './pages/ProfilePage';
import RegisterPage from './pages/RegisterPage';
import ScratchCheckPage from './pages/ScratchCheckPage';
import ShopPage from './pages/ShopPage';
import VetProfilePage from './pages/VetProfilePage';
import VetsPage from './pages/VetsPage';

function HtmlRedirect({ to }) {
  const { search } = useLocation();
  return <Navigate to={to + search} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <PetHubProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/adopt"
            element={
              <RequireAuth>
                <AdoptPage />
              </RequireAuth>
            }
          />
          <Route
            path="/pet-details"
            element={
              <RequireAuth>
                <PetDetailsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/post-pet"
            element={
              <RequireAuth>
                <PostPetPage />
              </RequireAuth>
            }
          />
          <Route
            path="/my-requests"
            element={
              <RequireAuth>
                <MyRequestsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/shop"
            element={
              <RequireAuth>
                <ShopPage />
              </RequireAuth>
            }
          />
          <Route
            path="/product"
            element={
              <RequireAuth>
                <ProductPage />
              </RequireAuth>
            }
          />
          <Route
            path="/cart"
            element={
              <RequireAuth>
                <CartPage />
              </RequireAuth>
            }
          />
          <Route
            path="/checkout"
            element={
              <RequireAuth>
                <CheckoutPage />
              </RequireAuth>
            }
          />
          <Route
            path="/orders"
            element={
              <RequireAuth>
                <OrdersPage />
              </RequireAuth>
            }
          />
          <Route
            path="/vets"
            element={
              <RequireAuth>
                <VetsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/vet-profile"
            element={
              <RequireAuth>
                <VetProfilePage />
              </RequireAuth>
            }
          />
          <Route
            path="/ai-chat"
            element={
              <RequireAuth>
                <AiChatPage />
              </RequireAuth>
            }
          />
          <Route
            path="/scratch-check"
            element={
              <RequireAuth>
                <ScratchCheckPage />
              </RequireAuth>
            }
          />
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <DashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/profile"
            element={
              <RequireAuth>
                <ProfilePage />
              </RequireAuth>
            }
          />
          <Route
            path="/notifications"
            element={
              <RequireAuth>
                <NotificationsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth>
                <AdminPage />
              </RequireAuth>
            }
          />

          {/* .html compatibility aliases */}
          <Route path="/index.html" element={<HtmlRedirect to="/" />} />
          <Route path="/login.html" element={<HtmlRedirect to="/login" />} />
          <Route path="/register.html" element={<HtmlRedirect to="/register" />} />
          <Route path="/adopt.html" element={<HtmlRedirect to="/adopt" />} />
          <Route path="/pet-details.html" element={<HtmlRedirect to="/pet-details" />} />
          <Route path="/post-pet.html" element={<HtmlRedirect to="/post-pet" />} />
          <Route path="/my-requests.html" element={<HtmlRedirect to="/my-requests" />} />
          <Route path="/shop.html" element={<HtmlRedirect to="/shop" />} />
          <Route path="/product.html" element={<HtmlRedirect to="/product" />} />
          <Route path="/cart.html" element={<HtmlRedirect to="/cart" />} />
          <Route path="/checkout.html" element={<HtmlRedirect to="/checkout" />} />
          <Route path="/orders.html" element={<HtmlRedirect to="/orders" />} />
          <Route path="/vets.html" element={<HtmlRedirect to="/vets" />} />
          <Route path="/vet-profile.html" element={<HtmlRedirect to="/vet-profile" />} />
          <Route path="/ai-chat.html" element={<HtmlRedirect to="/ai-chat" />} />
          <Route path="/scratch-check.html" element={<HtmlRedirect to="/scratch-check" />} />
          <Route path="/dashboard.html" element={<HtmlRedirect to="/dashboard" />} />
          <Route path="/profile.html" element={<HtmlRedirect to="/profile" />} />
          <Route path="/notifications.html" element={<HtmlRedirect to="/notifications" />} />
          <Route path="/admin.html" element={<HtmlRedirect to="/admin" />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toast />
      </PetHubProvider>
    </BrowserRouter>
  );
}
