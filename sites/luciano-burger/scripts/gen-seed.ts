// Gera supabase/seed.sql a partir de src/data/menu.ts:  npm run seed:sql
import { writeFileSync } from 'node:fs';
import { PRODUCTS } from '../src/data/menu.ts';

const q = (v: string | null | undefined) => (v == null ? 'null' : `'${v.replace(/'/g, "''")}'`);
const rows = PRODUCTS.map((p, i) =>
  `  (${q(p.id)}, ${q(p.name)}, ${q(p.description)}, ${q(p.category)}, ${p.price ?? 'null'}, ${p.options ? q(JSON.stringify(p.options)) + '::jsonb' : 'null'}, ${q(p.image)}, ${q(p.art)}, ${p.available}, ${!!p.featured}, ${i})`,
);
const sql = `-- Gerado automaticamente por scripts/gen-seed.ts — cardápio oficial Luciano Burger
insert into public.products (id, name, description, category, price, options, image_url, art, available, featured, sort_order) values
${rows.join(',\n')}
on conflict (id) do update set
  name = excluded.name, description = excluded.description, category = excluded.category,
  price = excluded.price, options = excluded.options, image_url = excluded.image_url, art = excluded.art,
  available = excluded.available, featured = excluded.featured, sort_order = excluded.sort_order, updated_at = now();
`;
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql);
console.log(`seed.sql gerado com ${rows.length} produtos`);
