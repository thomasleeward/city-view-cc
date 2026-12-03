import {brandLogoSource, type BrandLogos} from './site-brand';
import './site-brand-logo.css';

export function resolveFooterLogo(logos: BrandLogos | undefined, surface: 'light' | 'dark') {
  const source = brandLogoSource(logos, 'footer', surface);
  const placement = logos?.footerPlacement ?? 'default';
  return {nativeSource: source, placement, showNative: placement === 'default' || (!source && placement !== 'hidden')};
}

export function FooterLogoRow({source, alignment, name}: {source?: string; alignment?: BrandLogos['footerAlignment']; name: string}) {
  if (!source) return null;
  return <div className="proof-footer-logo-row" data-alignment={alignment ?? 'left'}>
    <a href="/" aria-label={name + ' home'}><img src={source} alt={name}/></a>
  </div>;
}
