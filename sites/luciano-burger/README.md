# Luciano Burger — site da hamburgueria

React + TypeScript + Vite + Tailwind CSS + Lucide Icons, com cardápio opcionalmente servido pelo Supabase (PostgreSQL).

## Rodar

```bash
npm install
npm run dev       # desenvolvimento em http://localhost:5173
npm run build     # gera a pasta dist/ (site estático, pronto para Netlify, Vercel, Hostinger etc.)
npm run preview   # serve o build localmente
```

## ⚠️ Dados que faltam configurar (nada foi inventado)

Tudo fica em **`src/config/site.ts`**:

| Campo | Situação | O que acontece enquanto vazio |
|---|---|---|
| `whatsappNumber` | **não fornecido** | botões de WhatsApp avisam que o envio estará disponível em breve; “Finalizar pelo WhatsApp” fica desabilitado |
| `instagram` | não fornecido | ícones/links ocultos |
| `address` | não fornecido | item oculto na seção Contato |
| `hours` | não fornecido | item oculto na seção Contato |

Formato do WhatsApp: só dígitos com país + DDD, ex. `55` + `DDD` + número.

**Preços:** só foram informados os da Batata Frita (P R$ 13 / M R$ 17 / G R$ 20) e do Filé com Fritas (Opção 1 R$ 37 / Opção 2 R$ 47). Os demais aparecem como “Consultar valor”. No carrinho o total soma apenas os valores conhecidos e avisa quantos itens têm valor a confirmar; a mensagem do WhatsApp diz o mesmo. Para cadastrar preços, edite `price` em `src/data/menu.ts` (ou no Supabase). Os detalhes das “Opção 1/2” do Filé com Fritas também precisam ser confirmados.

## Banco de dados (Supabase) — opcional

Sem configuração o site usa o cardápio local (`src/data/menu.ts`) e funciona normalmente.

1. Crie um projeto em supabase.com.
2. SQL Editor → rode `supabase/schema.sql` e depois `supabase/seed.sql` (cadastra os 47 itens oficiais).
3. Copie `.env.example` para `.env` e preencha com Project Settings → API:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=chave-anon-publica
   ```
4. `npm run build` de novo (as variáveis entram no build). Na hospedagem, cadastre as mesmas variáveis.

A partir daí, preço, disponibilidade (`available`), destaque (`featured`), ordem e foto (`image_url`) são editados no **Table Editor** do Supabase. A tabela é somente leitura para o público (RLS). Se o Supabase falhar, o site volta para o cardápio local.

> O SQL foi validado num PostgreSQL local (PGlite). A conexão com um projeto Supabase real **não foi testada**, pois nenhum projeto/credencial foi fornecido.

Se mudar `src/data/menu.ts`, gere o seed de novo com `npm run seed:sql`.

## Imagens

O site **não usa fotos de terceiros**. Hambúrgueres, sanduíches e filés são ilustrados automaticamente a partir dos ingredientes oficiais de cada item (`src/components/BurgerStack.tsx`). Por exemplo, o X-Tudo aparece com todas as camadas e o X-Burguer só com as dele. Bebidas e porções usam ilustrações próprias (`src/components/ProductArt.tsx`).

Quando houver **fotos reais dos lanches da Luciano Burger**, coloque-as em `public/images/` e preencha o campo `image` do produto em `src/data/menu.ts` (ex.: `image: 'images/x-bacon.webp'`) ou a coluna `image_url` no Supabase. A foto substitui a ilustração automaticamente.

O logotipo é tipográfico (`src/components/Logo.tsx`); troque pelo oficial se houver.

## Estrutura

```
src/
  config/site.ts          dados da loja (WhatsApp, Instagram, endereço, horário)
  data/menu.ts            cardápio oficial + categorias
  context/CartContext.tsx carrinho (salvo no navegador)
  hooks/useMenu.ts        carrega do Supabase ou usa o local
  lib/whatsapp.ts         monta a mensagem do pedido
  components/             Header, Hero, Highlights, Anatomy, MenuSection, ProductCard,
                          ProductModal, CartDrawer, About, Contact, Footer...
supabase/schema.sql, seed.sql
```
