const origin=process.env.NEXT_PUBLIC_SITE_URL||'https://www.cityviewcc.com';
export default function robots() {return {rules:{userAgent:'*',allow:'/'},sitemap:new URL('/sitemap.xml',origin).href};}
