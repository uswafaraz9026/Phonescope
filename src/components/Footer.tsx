import { Link } from 'react-router-dom';
import { useApp } from '../context/AuthContext';

export function Footer() {
  const { profile } = useApp();

  return (
    <footer className="mt-10 border-t-4 border-[#0c3b87] bg-[#082454] text-white/90">
      <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-5">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="font-display text-lg font-extrabold tracking-tight text-white">
              PHONESCOPE<span className="text-sky-300 font-medium">.pk</span>
            </Link>
            <p className="mt-2 text-xs leading-relaxed text-sky-100/80">
              Latest mobile phone prices in Pakistan, detailed specs, side-by-side comparisons, and honest reviews.
            </p>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold text-amber-300">Mobile Directory</h4>
            <ul className="mt-2.5 space-y-1.5 text-xs text-sky-100">
              <li><Link to="/mobiles" className="hover:text-white hover:underline">All Smartphones</Link></li>
              <li><Link to="/upcoming-mobiles" className="hover:text-white hover:underline">Upcoming Mobiles</Link></li>
              <li><Link to="/brands" className="hover:text-white hover:underline">Brands Directory</Link></li>
              <li><Link to="/prices" className="hover:text-white hover:underline">Mobile Prices</Link></li>
              <li><Link to="/compare" className="hover:text-white hover:underline">Compare Phones</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold text-amber-300">Editorial</h4>
            <ul className="mt-2.5 space-y-1.5 text-xs text-sky-100">
              <li><Link to="/news" className="hover:text-white hover:underline">Latest News</Link></li>
              <li><Link to="/reviews" className="hover:text-white hover:underline">Phone Reviews</Link></li>
              <li><Link to="/about" className="hover:text-white hover:underline">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-white hover:underline">Contact & Corrections</Link></li>
              {(profile?.role === 'admin' || profile?.role === 'editor') && (
                <li><Link to="/admin" className="font-semibold text-amber-300 hover:underline">Editorial CMS</Link></li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold text-amber-300">Legal & SEO</h4>
            <ul className="mt-2.5 space-y-1.5 text-xs text-sky-100">
              <li><Link to="/privacy-policy" className="hover:text-white hover:underline">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white hover:underline">Terms & Conditions</Link></li>
              <li><Link to="/cookies" className="hover:text-white hover:underline">Cookie Policy</Link></li>
              <li><a href="/sitemap.xml" className="hover:text-white hover:underline">XML Sitemap</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-2 border-t border-white/15 pt-4 text-[11px] text-sky-100/75 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PhoneScope.pk. Retail prices in Pakistan are subject to dealer updates.</p>
          <p>Original mobile catalog · Live PostgreSQL data</p>
        </div>
      </div>
    </footer>
  );
}
