'use client';

import {createContext, useContext, type ReactNode} from 'react';
import {brandLogoSource, type BrandLogos} from './site-brand';
import {FooterLogoRow, resolveFooterLogo} from './site-brand-logo';
import './site-chrome-logos.css';

const BrandContext = createContext<{logos?: BrandLogos; name?: string}>({});

export function SiteBrandProvider({logos, name, children}: {logos?: BrandLogos; name?: string; children: ReactNode}) {
  return <BrandContext.Provider value={{logos, name}}>{children}</BrandContext.Provider>;
}

export function HeaderLogoArtwork({surface = 'light', link = false, children}: {surface?: 'light' | 'dark'; link?: boolean; children: ReactNode}) {
  const {logos, name} = useContext(BrandContext);
  const source = brandLogoSource(logos, 'header', surface);
  if (!source) return children;
  const artwork = <img className="proof-header-logo-artwork" src={source} alt={name ?? 'Website home'}/>;
  return link ? <a href="/">{artwork}</a> : artwork;
}

export function FooterLogoArtwork({position = 'default', surface = 'dark', children}: {position?: 'above' | 'below' | 'default'; surface?: 'light' | 'dark'; children?: ReactNode}) {
  const {logos, name} = useContext(BrandContext);
  const logo = resolveFooterLogo(logos, surface);
  if(position === 'default') {
    if(!logo.showNative) return null;
    return logo.nativeSource ? <img className="proof-footer-native-logo" src={logo.nativeSource} alt={name ?? 'Website logo'}/> : children;
  }
  return logo.placement === position ? <FooterLogoRow source={logo.nativeSource} alignment={logos?.footerAlignment} name={name ?? 'Website'}/> : null;
}
