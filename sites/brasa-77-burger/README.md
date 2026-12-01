# BRASA 77 BURGER: site da hamburgueria

Site completo e funcional de uma hamburgueria premium fictícia. Foi feito em HTML, CSS e JavaScript puros, sem dependências nem etapa de build.

## Como abrir

- **Mais simples:** dê dois cliques em `index.html`. Funciona direto do arquivo.
- **Com servidor local (recomendado):** na pasta do projeto, rode `python3 -m http.server 8080` e acesse http://localhost:8080
- **Publicar:** envie a pasta inteira para GitHub Pages, Netlify, Vercel ou qualquer hospedagem estática.

## Estrutura

```
brasa-77-burger/
├── index.html            Página única com todas as seções
├── css/styles.css        Estilos (tokens de cor, layout, animações, responsivo)
├── js/
│   ├── config.js         ⚙️  DADOS DA LOJA: WhatsApp, endereço, horários, taxas, cupons
│   ├── products.js       🍔 CARDÁPIO: produtos, categorias, preços, promoções, avaliações
│   ├── utils.js          Formatação em reais, máscaras, localStorage, horário de funcionamento
│   ├── icons.js          Ícones SVG reutilizáveis
│   ├── cart.js           Carrinho: estado, regras de preço, cupom, frete, persistência
│   ├── components.js     Componentes reutilizáveis (cards de produto, promoção, avaliação…)
│   ├── layers.js         Gaveta, modal, toasts, área de transferência
│   ├── whatsapp.js       Montagem da mensagem do pedido e do link wa.me
│   ├── checkout.js       Formulário, validação, resumo e envio
│   └── app.js            Renderização, navegação, cardápio, animações
└── assets/img/           Logo, favicon e ilustrações (usadas se uma foto não carregar)
```

## Colocar os dados reais

Abra `js/config.js` e troque:

| Campo | O que é |
|---|---|
| `whatsappNumber` | Número que recebe os pedidos. Só dígitos, com 55 + DDD (ex.: `"5511987654321"`) |
| `phoneDisplay` | Telefone exibido no site |
| `pixKey` | Chave Pix mostrada no checkout |
| `address`, `social`, `email` | Endereço, redes sociais e e-mail |
| `deliveryFee`, `freeDeliveryFrom`, `minimumOrder` | Taxa de entrega, valor para frete grátis e pedido mínimo |
| `hours` | Horário por dia da semana (aceita horário que passa da meia-noite) |
| `coupons` | Cupons de desconto (percentual ou valor fixo, com mínimo) |

## Editar o cardápio

Em `js/products.js`, cada produto tem `name`, `description`, `price` e `image`.

- **Pôr em promoção:** adicione `oldPrice` (preço antigo). O produto aparece em *Promoções* com o preço riscado e o selo de desconto.
- **Mostrar em Mais vendidos:** adicione `bestSeller: true`.
- **Selo no card:** use `badge: "NOVO"`.
- **Fotos próprias:** coloque o arquivo em `assets/img/` e use `image: "assets/img/minha-foto.jpg"`.

As fotos de exemplo vêm do Unsplash. Se alguma não carregar, o site mostra automaticamente uma ilustração da categoria, então nenhuma imagem fica quebrada. Para um site de verdade, use fotos próprias dos produtos.

## Funcionalidades

- Carrinho completo: adicionar, remover (com "desfazer"), aumentar e diminuir quantidades, subtotal, desconto, frete e total. Fica salvo no `localStorage` e é sincronizado entre abas.
- Cupons (`BRASA10`, `PRIMEIRA77`), barra de progresso para o frete grátis e pedido mínimo.
- Checkout em 3 etapas:
  1. **Dados:** máscara de telefone, validação dos campos e Pix, dinheiro com troco ou cartão (crédito, débito ou VR).
  2. **Resumo:** número do pedido e prévia da mensagem.
  3. **Envio pelo WhatsApp:** a mensagem vai organizada com itens, quantidades, valores, endereço e pagamento.
- Os dados do cliente podem ficar lembrados no aparelho.
- Cardápio com abas por categoria e busca sem diferenciar acentos.
- Status "Aberto agora / Fechado", calculado pelo horário configurado.
- Contagem regressiva da oferta da semana.
- Animações de entrada, brasas no hero, miniatura que "voa" até o carrinho e efeitos de hover. Tudo isso respeita a opção "reduzir movimento" do sistema.
- Layout responsivo: menu lateral e barra fixa do carrinho no celular, checkout em tela cheia.
- Acessibilidade: diálogos com foco preso, tecla ESC para fechar, rótulos ARIA e link "pular para o conteúdo".
