import { Link } from 'react-router-dom';
import type { BrandDTO } from '../types/api';

interface DirectorySidebarProps {
  brands: BrandDTO[];
  onNavigate?: () => void;
}

function SidebarHeader({ title }: { title: string }) {
  return (
    <div className="border-y border-[#1e5cb5]/60 bg-[#071f4a] px-2.5 py-1.5 text-center text-[11px] font-bold tracking-wide text-white">
      {title}
    </div>
  );
}

function SidebarLink({
  to,
  label,
  tag,
  onClick,
}: {
  to: string;
  label: string;
  tag?: string;
  onClick?: () => void;
}) {
  return (
    <li>
      <Link
        to={to}
        onClick={onClick}
        className="flex items-center justify-between gap-1 px-3 py-1 text-[12px] leading-snug text-white/95 transition-colors hover:bg-white/15 hover:text-white"
      >
        <span className="truncate">{label}</span>
        {tag && (
          <span className="shrink-0 font-mono text-[9px] font-bold text-amber-300">
            {tag}
          </span>
        )}
      </Link>
    </li>
  );
}

export function DirectorySidebar({ brands, onNavigate }: DirectorySidebarProps) {
  return (
    <aside
      aria-label="Smartphone filter directory"
      className="portal-sidebar-bg w-full overflow-hidden rounded-sm border border-[#071f4a] text-white shadow-sm"
    >
      {/* Top Quick Links */}
      <ul className="py-1.5 text-center divide-y divide-white/10">
        <li>
          <Link
            to="/search"
            onClick={onNavigate}
            className="block px-2 py-1.5 text-[11.5px] font-semibold underline decoration-white/60 hover:bg-white/10"
          >
            Advance Search
          </Link>
        </li>
        <li>
          <Link
            to="/compare"
            onClick={onNavigate}
            className="block px-2 py-1.5 text-[11.5px] font-semibold underline decoration-white/60 hover:bg-white/10"
          >
            Compare Mobiles
          </Link>
        </li>
        <li>
          <Link
            to="/reviews"
            onClick={onNavigate}
            className="block px-2 py-1.5 text-[11.5px] font-semibold underline decoration-white/60 hover:bg-white/10"
          >
            Reviews & Tests
          </Link>
        </li>
      </ul>

      {/* Network */}
      <SidebarHeader title="Search by Network" />
      <ul className="py-1">
        <SidebarLink to="/mobiles?has5g=false" label="4G Mobile Prices" onClick={onNavigate} />
        <SidebarLink to="/mobiles?has5g=true" label="5G Mobiles" tag="NEW" onClick={onNavigate} />
        <SidebarLink to="/mobiles?pta=true" label="PTA Approved" onClick={onNavigate} />
        <SidebarLink to="/upcoming-mobiles" label="Upcoming 2027" tag="NEW" onClick={onNavigate} />
      </ul>

      {/* Brands */}
      <SidebarHeader title="Search by Brand" />
      <ul className="py-1">
        {brands.map((b) => (
          <SidebarLink
            key={b.id}
            to={`/brands/${b.slug}`}
            label={`${b.name} Mobile`}
            onClick={onNavigate}
          />
        ))}
        <SidebarLink to="/brands" label="All Brands..." onClick={onNavigate} />
      </ul>

      {/* Price */}
      <SidebarHeader title="Search by Price" />
      <ul className="py-1">
        <SidebarLink to="/mobiles?minPrice=300000&sort=price_desc" label="Prices > 300,000" onClick={onNavigate} />
        <SidebarLink to="/mobiles?minPrice=200000&maxPrice=300000&sort=price_desc" label="200,001 - 300,000" onClick={onNavigate} />
        <SidebarLink to="/mobiles?minPrice=120000&maxPrice=200000&sort=price_desc" label="120,001 - 200,000" onClick={onNavigate} />
        <SidebarLink to="/mobiles?minPrice=80000&maxPrice=120000&sort=price_desc" label="80,001 - 120,000" onClick={onNavigate} />
        <SidebarLink to="/mobiles?maxPrice=80000&sort=price_asc" label="Prices < 80,000" onClick={onNavigate} />
        <SidebarLink to="/prices" label="All Mobile Prices" onClick={onNavigate} />
      </ul>

      {/* RAM */}
      <SidebarHeader title="Search by RAM" />
      <ul className="py-1">
        <SidebarLink to="/mobiles?ram=8" label="8GB RAM Mobiles" onClick={onNavigate} />
        <SidebarLink to="/mobiles?ram=12" label="12GB RAM Mobiles" onClick={onNavigate} />
        <SidebarLink to="/mobiles?ram=16" label="16GB & above RAM" tag="NEW" onClick={onNavigate} />
      </ul>

      {/* Screen */}
      <SidebarHeader title="Search by Screen" />
      <ul className="py-1">
        <SidebarLink to="/mobiles?displaySize=6&maxDisplaySize=6.7" label="6.0 inch - 6.7 inch" onClick={onNavigate} />
        <SidebarLink to="/mobiles?displaySize=6.7&maxDisplaySize=7.0" label="6.7 inch - 7.0 inch" onClick={onNavigate} />
        <SidebarLink to="/mobiles?displaySize=7.5" label="7.5 inch+ Foldables" onClick={onNavigate} />
      </ul>

      {/* Camera */}
      <SidebarHeader title="Search by Cam" />
      <ul className="py-1">
        <SidebarLink to="/mobiles?camera=200" label="200 MP Mobiles" tag="PRO" onClick={onNavigate} />
        <SidebarLink to="/mobiles?camera=50" label="50 MP Mobiles" onClick={onNavigate} />
        <SidebarLink to="/mobiles?camera=48" label="48 MP+ Mobiles" onClick={onNavigate} />
      </ul>

      {/* Battery */}
      <SidebarHeader title="Search by Battery" />
      <ul className="py-1">
        <SidebarLink to="/mobiles?battery=6000" label="6000 mAh+ Phones" onClick={onNavigate} />
        <SidebarLink to="/mobiles?battery=5000" label="5000 mAh+ Phones" onClick={onNavigate} />
      </ul>

      {/* Display Refresh */}
      <SidebarHeader title="Search by Display" />
      <ul className="py-1">
        <SidebarLink to="/mobiles?refreshRate=144" label="144Hz Display" onClick={onNavigate} />
        <SidebarLink to="/mobiles?refreshRate=120" label="120Hz Display" onClick={onNavigate} />
      </ul>

      {/* OS */}
      <SidebarHeader title="Search by OS" />
      <ul className="py-1 pb-2.5">
        <SidebarLink to="/mobiles?os=Android" label="Android Phones" onClick={onNavigate} />
        <SidebarLink to="/mobiles?os=iOS" label="iPhone (iOS)" onClick={onNavigate} />
      </ul>
    </aside>
  );
}
