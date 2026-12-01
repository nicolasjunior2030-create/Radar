import { useCallback, useState } from 'react';
import { About } from './components/About.tsx';
import { Anatomy } from './components/Anatomy.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Contact } from './components/Contact.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { Hero } from './components/Hero.tsx';
import { Highlights } from './components/Highlights.tsx';
import { MenuSection } from './components/MenuSection.tsx';
import { MobileCartBar } from './components/MobileCartBar.tsx';
import { needsModal } from './components/ProductCard.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import { Toaster } from './components/Toaster.tsx';
import { useCart } from './context/CartContext.tsx';
import { useMenu } from './hooks/useMenu.ts';
import { toast } from './lib/toast.ts';
import type { Product } from './types.ts';

export default function App() {
  const { products } = useMenu();
  const { add } = useCart();
  const [selected, setSelected] = useState<Product | null>(null);
  const extras = products.filter((p) => p.category === 'adicionais');

  /** Lanches e itens com opções abrem o modal; os demais vão direto ao carrinho. */
  const onSelect = useCallback(
    (p: Product) => {
      if (needsModal(p)) return setSelected(p);
      add({ productId: p.id, name: p.name, unitPrice: p.price, extras: [], note: '', qty: 1, image: p.image, art: p.art, description: p.description });
      toast(`${p.name} adicionado ao carrinho`);
    },
    [add],
  );
  const close = useCallback(() => setSelected(null), []);

  return (
    <>
      <a href="#cardapio" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-ink-950">
        Pular para o cardápio
      </a>
      <Header />
      <main>
        <Hero products={products} onSelect={onSelect} />
        <Highlights products={products} onSelect={onSelect} />
        <Anatomy product={products.find((p) => p.id === 'x-gourmet')} onSelect={onSelect} />
        <MenuSection products={products} onSelect={onSelect} />
        <About />
        <Contact />
      </main>
      <Footer />
      <MobileCartBar />
      <CartDrawer />
      <ProductModal product={selected} extras={extras} onClose={close} />
      <Toaster />
    </>
  );
}
