import { Link } from 'react-router-dom';
import type { BrandDTO } from '../types/api';

export function BrandCard({ brand }: { brand: BrandDTO }) {
  return (
    <Link
      to={`/brands/${brand.slug}`}
      className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg font-display text-sm font-bold tracking-tight text-white"
          style={{ backgroundColor: brand.accentColor }}
        >
          {brand.monogram}
        </span>
        {brand.phoneCount !== undefined && (
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {brand.phoneCount} {brand.phoneCount === 1 ? 'model' : 'models'}
          </span>
        )}
      </div>
      <div className="mt-4">
        <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-brand-700 transition-colors">
          {brand.name}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">{brand.country}</p>
      </div>
    </Link>
  );
}
