import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { SearchModal } from './components/SearchModal';
import { AuthProvider } from './context/AuthContext';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { BrandDetailPage, BrandsListPage } from './pages/BrandsPage';
import { ComparePage } from './pages/ComparePage';
import { ArticleDetailPage, ArticlesListPage } from './pages/EditorialPages';
import { HomePage } from './pages/HomePage';
import { MobilesPage } from './pages/MobilesPage';
import { PhoneDetailPage } from './pages/PhoneDetailPage';
import { SearchPage } from './pages/SearchPage';
import { AboutPage, ContactPage, LegalPage, NotFoundPage } from './pages/StaticPages';

function AppShell() {
  const location = useLocation();
  const isAdminRoute = location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [location.pathname, location.hash]);

  if (isAdminRoute) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/*" element={<AdminPage />} />
      </Routes>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Header />
      <SearchModal />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/mobiles" element={<MobilesPage mode="all" />} />
          <Route path="/mobiles/:slug" element={<PhoneDetailPage />} />
          <Route path="/brands" element={<BrandsListPage />} />
          <Route path="/brands/:slug" element={<BrandDetailPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/compare/:slug" element={<ComparePage />} />
          <Route path="/prices" element={<MobilesPage mode="prices" />} />
          <Route path="/prices/:slug" element={<MobilesPage mode="prices" />} />
          <Route path="/upcoming-mobiles" element={<MobilesPage mode="upcoming" />} />
          <Route path="/news" element={<ArticlesListPage />} />
          <Route path="/news/:slug" element={<ArticleDetailPage />} />
          <Route path="/reviews" element={<ArticlesListPage defaultCategory="Reviews" />} />
          <Route path="/reviews/:slug" element={<ArticleDetailPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/cookies" element={<LegalPage type="cookies" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
