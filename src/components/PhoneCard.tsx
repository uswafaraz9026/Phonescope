import { Link } from 'react-router-dom';
import { ArrowLeftRight, Check } from 'lucide-react';
import { availabilityLabel, formatPkr, formatRs } from '../lib/format';
import { useApp } from '../context/AuthContext';
import type { SmartphoneDTO } from '../types/api';
import { PhoneImage } from './PhoneImage';

interface PhoneCardProps {
  phone: SmartphoneDTO;
  variant?: 'standard' | 'directory';
}

export function PhoneCard({ phone, variant = 'standard' }: PhoneCardProps) {
  const { compareSlugs, toggleCompareSlug } = useApp();
  const inCompare = compareSlugs.includes(phone.slug);
  const displayPrice = phone.officialPricePkr ?? phone.estimatedPricePkr;
  const isEstimated = phone.officialPricePkr == null && phone.estimatedPricePkr != null;

  if (variant === 'directory') {
    return (
      <article className="group flex flex-col items-center rounded-sm bg-white p-2 text-center transition-colors hover:bg-slate-50">
        <Link
          to={`/mobiles/${phone.slug}`}
          className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded border border-slate-100 bg-white"
        >
          <PhoneImage
            src={phone.mainImage}
            alt={phone.name}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
          {phone.launchStatus === 'upcoming' && (
            <span className="absolute left-1 top-1 rounded-sm bg-[#c8102e] px-1.5 py-0.5 text-[9px] font-bold text-white">
              EXP
            </span>
          )}
        </Link>

        <Link
          to={`/mobiles/${phone.slug}`}
          className="mt-2 line-clamp-2 min-h-[30px] text-[12px] font-medium leading-tight text-[#144394] hover:text-[#c8102e] hover:underline"
        >
          {phone.name}
        </Link>

        <p className="mt-1 font-mono text-[11.5px] font-bold text-[#1e3a8a] tabular-nums">
          {isEstimated ? 'Est. ' : ''}
          {formatRs(displayPrice)}
        </p>

        <button
          type="button"
          onClick={() => toggleCompareSlug(phone.slug)}
          className={`mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
            inCompare
              ? 'bg-[#0c3b87] text-white'
              : 'text-slate-500 hover:bg-slate-200/70 hover:text-[#0c3b87]'
          }`}
        >
          {inCompare ? <Check className="h-2.5 w-2.5" /> : <ArrowLeftRight className="h-2.5 w-2.5" />}
          <span>{inCompare ? 'Added' : 'Compare'}</span>
        </button>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1655b8] hover:shadow-md">
      <Link to={`/mobiles/${phone.slug}`} className="block aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <PhoneImage
          src={phone.mainImage}
          alt={phone.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-3.5">
        <p className="text-[11px] text-slate-500">
          {phone.brandName} · {availabilityLabel(phone.availability)}
          {phone.keyHas5g ? ' · 5G' : ''}
        </p>

        <Link to={`/mobiles/${phone.slug}`} className="mt-1">
          <h3 className="font-display text-sm font-semibold leading-snug text-[#144394] group-hover:text-[#c8102e] transition-colors">
            {phone.name}
          </h3>
        </Link>

        <p className="mt-1.5 text-[11px] text-slate-500">
          {phone.keyRamGb ? `${phone.keyRamGb} GB RAM` : 'RAM TBD'} ·{' '}
          {phone.keyStorageGb ? `${phone.keyStorageGb} GB` : 'Storage TBD'} ·{' '}
          {phone.keyBatteryMah ? `${phone.keyBatteryMah} mAh` : 'Battery TBD'}
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-slate-100 pt-3 mt-3">
          <div>
            <p className="text-[10px] text-slate-500">
              {isEstimated ? 'Estimated price' : phone.ptaApproved ? 'Official PTA' : 'Import market'}
            </p>
            <p className="font-mono text-sm font-bold text-[#1e3a8a] tabular-nums">
              {formatPkr(displayPrice)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => toggleCompareSlug(phone.slug)}
            aria-label={inCompare ? `Remove ${phone.name} from comparison` : `Add ${phone.name} to comparison`}
            className={`inline-flex h-8 items-center gap-1 rounded px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inCompare
                ? 'bg-[#0c3b87] text-white'
                : 'border border-slate-200 text-[#144394] hover:border-[#0c3b87] hover:bg-blue-50'
            }`}
          >
            {inCompare ? <Check className="h-3 w-3" /> : <ArrowLeftRight className="h-3 w-3" />}
            <span>{inCompare ? 'Added' : 'Compare'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
