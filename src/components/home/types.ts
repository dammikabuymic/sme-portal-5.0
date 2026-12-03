import { StoreDatabase, Product } from '../../types';

export interface HomePageProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  setActivePage: (page: 'home' | 'shop' | 'about' | 'contact') => void;
  setSelectedCategory: (catId: string) => void;
  setSelectedProduct: (product: Product) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  addToCart: (product: Product) => void;
  layout: string;
  primaryColor: string;
  buttonClass: string;
}

export interface HomeLayoutProps extends HomePageProps {
  latestProducts: Product[];
  hubCat: string;
  setHubCat: (cat: string) => void;
  hubSearch: string;
  setHubSearch: (s: string) => void;
}
