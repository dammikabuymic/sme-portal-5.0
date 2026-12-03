import { PageSectionItem } from './PageSectionGroup';

export const homeSections: readonly PageSectionItem[] = [
  { key: 'hero', label: 'Hero Banner', desc: 'Top visual banner with headline, badges, and quick CTA buttons' },
  { key: 'trustPillars', label: 'Trust Pillars & Value Props', desc: 'Horizontal trust icons and guarantee highlights' },
  { key: 'categories', label: 'Featured Categories Rail', desc: 'Curated collection cards with quick filtering' },
  { key: 'shoppingHub', label: 'Direct Shopping Hub', desc: 'Interactive search and catalog browser on home page' },
  { key: 'promoBanner', label: 'Mid-Page Promo Banner', desc: 'Full-width visual promotional discount card' },
  { key: 'latestProducts', label: 'Latest & Fast-Moving Products', desc: 'Featured curated products showcase grid' },
  { key: 'brandStory', label: 'Brand Heritage & Story Showcase', desc: 'Editorial brand story, heritage provenance, and showcase card' },
  { key: 'glossary', label: 'Domain Terminology & Glossary', desc: 'Educational domain guides, materials, and specialized glossary' },
  { key: 'testimonials', label: 'Customer Testimonials', desc: 'Social proof and customer satisfaction reviews' },
  { key: 'newsletter', label: 'VIP Newsletter Box', desc: 'Email subscription signup card' },
  { key: 'recentOrdersPopup', label: 'Recently Ordered Social Proof Popup', desc: 'Floating notification popup displaying random catalog items or actual customer orders per device' }
];

export const shopSections: readonly PageSectionItem[] = [
  { key: 'hero', label: 'Retail Hero Banner', desc: 'Curated collection header with order fulfillment guarantee' },
  { key: 'filters', label: 'Category & Search Filter Bar', desc: 'Mobile pills bar and desktop sticky category filter sidebar' },
  { key: 'products', label: 'Products Catalog Grid', desc: 'Itemized product grid with sorting, search results, and quick cart actions' }
];

export const aboutSections: readonly PageSectionItem[] = [
  { key: 'header', label: 'Page Header & Tagline', desc: 'Heritage tag, main page title, and mission introduction' },
  { key: 'story', label: 'Brand Story & Bio', desc: 'Detailed heritage history and ethical craftsmanship statement' },
  { key: 'values', label: 'Quality & Sourcing Values', desc: 'Authenticity benchmarks and quality guarantee badge cards' },
  { key: 'image', label: 'Featured Facility Visual', desc: 'High-resolution workshop, atelier, or brand photography' }
];

export const contactSections: readonly PageSectionItem[] = [
  { key: 'header', label: 'Contact Header & Greeting', desc: 'Customer greeting badge, title, and communication overview' },
  { key: 'officeInfo', label: 'Office & Operational Details', desc: 'Physical address, hotline phone, email, and operating hours card' },
  { key: 'map', label: 'Interactive Location Map View', desc: 'Geographic location coordinates and pinpoint display' },
  { key: 'form', label: 'Customer Inquiry Form', desc: 'Direct message submission form for customer support' }
];
