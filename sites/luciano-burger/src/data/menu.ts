import type { Category, Product } from '../types.ts';

/**
 * Cardápio oficial da Luciano Burger.
 * Fonte local usada quando o Supabase não está configurado (e base para o seed do banco).
 * Ingredientes exatamente como fornecidos. `price: null` = "Consultar valor".
 * Imagens: caminhos relativos a /public. As fotos atuais são ilustrativas.
 */

export const CATEGORIES: Category[] = [
  { id: 'hamburgueres', label: 'Hambúrgueres', short: 'Burgers' },
  { id: 'especiais', label: 'Sanduíches especiais', short: 'Especiais' },
  { id: 'files', label: 'Filés', short: 'Filés' },
  { id: 'porcoes', label: 'Porções', short: 'Porções' },
  { id: 'bebidas', label: 'Bebidas', short: 'Bebidas' },
  { id: 'adicionais', label: 'Adicionais', short: 'Adicionais' },
];

const IMG = {
  hero: 'images/hero.webp',
  s1: 'images/slider1.webp',
  s2: 'images/slider2.webp',
  s3: 'images/slider3.webp',
  s4: 'images/slider4.webp',
};

const burger = (
  id: string,
  name: string,
  description: string,
  image: string,
  featured = false,
): Product => ({ id, name, description, category: 'hamburgueres', price: null, image, art: 'burger', available: true, featured });

export const PRODUCTS: Product[] = [
  // ---------------- HAMBÚRGUERES ----------------
  burger('x-gourmet', 'X-Gourmet', 'Hambúrguer caseiro duplo, queijo cheddar, bacon em fatias, cebola caramelizada no molho barbecue e tomate.', IMG.hero, true),
  burger('x-tudo', 'X-Tudo', 'Hambúrguer, frango desfiado, catupiry, salsicha, queijo, presunto, ovo, bacon, milho, ervilha e tomate.', IMG.s3, true),
  burger('x-bacon', 'X-Bacon', 'Hambúrguer, bacon, queijo, presunto e tomate.', IMG.s1, true),
  burger('x-burguer', 'X-Burguer', 'Hambúrguer, queijo, presunto e tomate.', IMG.s2),
  burger('x-calabresa', 'X-Calabresa', 'Hambúrguer, calabresa, ovo, queijo, presunto, milho, ervilha e tomate.', IMG.s2, true),
  burger('fran-bacon', 'Fran Bacon', 'Hambúrguer, frango desfiado, bacon, queijo, presunto e tomate.', IMG.s1),
  burger('bauru-especial', 'Bauru Especial', 'Hambúrguer, ovo, queijo, presunto, milho, ervilha e tomate.', IMG.s2),
  burger('eggs-burger', 'Eggs Burger', 'Hambúrguer, ovo, queijo, presunto e tomate.', IMG.s4),
  burger('hamburguer-especial', 'Hambúrguer Especial', 'Hambúrguer, ovo, salsicha, queijo, presunto, milho, ervilha e tomate.', IMG.s1),
  burger('hamburguer-simples', 'Hambúrguer Simples', 'Hambúrguer, ovo e tomate.', IMG.s2),

  // ---------------- SANDUÍCHES ESPECIAIS ----------------
  { id: 'x-especial', name: 'X-Especial', description: 'Filé mignon, frango desfiado, salsicha, queijo, presunto, ovo, bacon, milho, ervilha e tomate.', category: 'especiais', price: null, art: 'sandwich', available: true },
  { id: 'x-frango', name: 'X-Frango', description: 'Frango desfiado, catupiry, milho, ervilha e tomate.', category: 'especiais', price: null, art: 'sandwich', available: true },
  { id: 'x-dog', name: 'X-Dog', description: '2 salsichas, queijo, presunto e tomate.', category: 'especiais', price: null, art: 'sandwich', available: true },
  { id: 'lanche-bem', name: 'Lanche Bem', description: 'Hambúrguer, ovo, salsicha, bacon, queijo, presunto e tomate.', category: 'especiais', price: null, image: IMG.s3, art: 'burger', available: true },
  { id: 'sandubao', name: 'Sandubão', description: 'Hambúrguer, ovo, bacon, queijo, presunto, milho, ervilha e tomate.', category: 'especiais', price: null, image: IMG.s1, art: 'burger', available: true },
  { id: 'nordestino-caseiro', name: 'Nordestino Caseiro', description: 'Hambúrguer caseiro, queijo de coalho acebolado e tomate.', category: 'especiais', price: null, image: IMG.s4, art: 'burger', available: true, featured: true },
  { id: 'nordestino-de-sol', name: 'Nordestino de Sol', description: 'Isca de carne de sol, queijo coalho acebolado e tomate.', category: 'especiais', price: null, art: 'steak', available: true },
  { id: 'misto-quente', name: 'Misto Quente', description: '2 queijos e 2 presuntos.', category: 'especiais', price: null, art: 'toast', available: true },
  { id: 'torrada', name: 'Torrada', description: '4 queijos.', category: 'especiais', price: null, art: 'toast', available: true },

  // ---------------- FILÉS ----------------
  { id: 'file-shop', name: 'Filé Shop', description: 'Filé mignon, frango desfiado, ovo, queijo, presunto e tomate.', category: 'files', price: null, art: 'steak', available: true },
  { id: 'file-americano', name: 'Filé Americano', description: 'Filé mignon, ovo, queijo, presunto e tomate.', category: 'files', price: null, art: 'steak', available: true },
  { id: 'file-especial', name: 'Filé Especial', description: 'Filé mignon, queijo, presunto, milho, ervilha e tomate.', category: 'files', price: null, art: 'steak', available: true },
  { id: 'file-simples', name: 'Filé Simples', description: 'Filé mignon, queijo e tomate.', category: 'files', price: null, art: 'steak', available: true },
  { id: 'file-frango-desfiado', name: 'Filé de Frango Desfiado', description: 'Filé de frango desfiado, ovo, queijo, presunto, milho, ervilha e tomate.', category: 'files', price: null, art: 'sandwich', available: true },

  // ---------------- PORÇÕES ----------------
  {
    id: 'batata-frita', name: 'Batata Frita', description: 'Porção de batata frita. Escolha o tamanho.', category: 'porcoes', price: null, art: 'fries', available: true, featured: true,
    options: [
      { label: 'Pequena', price: 13 },
      { label: 'Média', price: 17 },
      { label: 'Grande', price: 20 },
    ],
  },
  {
    id: 'file-com-fritas', name: 'Filé com Fritas', description: 'Filé com batata frita. Consulte os detalhes de cada opção no atendimento.', category: 'porcoes', price: null, art: 'plate', available: true,
    options: [
      { label: 'Opção 1', price: 37 },
      { label: 'Opção 2', price: 47 },
    ],
  },

  // ---------------- BEBIDAS ----------------
  { id: 'agua-sem-gas', name: 'Água Mineral sem Gás', description: 'Água mineral sem gás.', category: 'bebidas', price: null, art: 'water', available: true },
  { id: 'agua-com-gas', name: 'Água Mineral com Gás', description: 'Água mineral com gás.', category: 'bebidas', price: null, art: 'water', available: true },
  { id: 'suco-laranja-300', name: 'Suco de Laranja 300 ml', description: 'Suco de laranja — 300 ml.', category: 'bebidas', price: null, art: 'juice', available: true },
  { id: 'suco-laranja-500', name: 'Suco de Laranja 500 ml', description: 'Suco de laranja — 500 ml.', category: 'bebidas', price: null, art: 'juice', available: true },
  { id: 'suco-laranja-1l', name: 'Suco de Laranja 1 Litro', description: 'Suco de laranja — 1 litro.', category: 'bebidas', price: null, art: 'juice', available: true },
  { id: 'refri-lata', name: 'Refrigerante Lata 350 ml', description: 'Refrigerante em lata — 350 ml.', category: 'bebidas', price: null, art: 'can', available: true },
  { id: 'refri-600', name: 'Refrigerante 600 ml', description: 'Refrigerante — 600 ml.', category: 'bebidas', price: null, art: 'bottle', available: true },
  { id: 'refri-1l', name: 'Refrigerante 1 Litro', description: 'Refrigerante — 1 litro.', category: 'bebidas', price: null, art: 'bottle', available: true },
  { id: 'grapette-290', name: 'Grapette 290 ml', description: 'Grapette — 290 ml.', category: 'bebidas', price: null, art: 'bottle', available: true },
  { id: 'cerveja-lata', name: 'Cerveja Lata', description: 'Cerveja em lata. Venda proibida para menores de 18 anos.', category: 'bebidas', price: null, art: 'beer', available: true },
];

/** Adicionais oficiais — escolhidos ao personalizar um lanche. Valores a consultar. */
const EXTRA_NAMES = [
  'Hambúrguer Caseiro',
  'Acréscimo na troca',
  'Filé Mignon',
  'Hambúrguer ou Catupiry',
  'Bacon ou Frango Desfiado',
  'Salsicha ou Ovo',
  'Queijo ou Presunto',
  'Calabresa',
  'Milho ou Ervilha',
  'Cebola ou Tomate',
  'Molho Caseiro',
];

const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

PRODUCTS.push(
  ...EXTRA_NAMES.map<Product>((name) => ({
    id: `adicional-${slug(name)}`,
    name,
    description: 'Adicional para personalizar seu lanche.',
    category: 'adicionais',
    price: null,
    art: 'extra',
    available: true,
  })),
);

/** Categorias cujos itens aceitam adicionais. */
export const CUSTOMIZABLE = new Set<string>(['hamburgueres', 'especiais', 'files']);
