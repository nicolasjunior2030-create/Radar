/* =========================================================================
   BRASA 77 BURGER — CONFIGURAÇÃO DA LOJA
   -------------------------------------------------------------------------
   Este é o ÚNICO arquivo que o proprietário precisa editar para colocar
   os dados reais da hamburgueria no ar.
   ========================================================================= */
window.BRASA = window.BRASA || {};

BRASA.config = {
  storeName: "BRASA 77 BURGER",

  /* WhatsApp que recebe os pedidos.
     Formato: código do país + DDD + número, SOMENTE DÍGITOS.
     Exemplo real: "5511987654321"  ->  +55 (11) 98765-4321
     Número abaixo é FICTÍCIO: troque pelo número real da loja. */
  whatsappNumber: "5511977777777",

  /* Número exibido no site (apenas visual). */
  phoneDisplay: "(11) 97777-7777",

  email: "contato@brasa77burger.com.br",

  /* Chave Pix exibida no checkout (fictícia). */
  pixKey: "pix@brasa77burger.com.br",

  address: {
    street: "Rua das Brasas, 77",
    district: "Vila Madalena",
    city: "São Paulo - SP",
    zip: "05435-077"
  },

  social: {
    instagram: "https://www.instagram.com/brasa77burger",
    facebook: "https://www.facebook.com/brasa77burger",
    tiktok: "https://www.tiktok.com/@brasa77burger",
    ifood: "https://www.ifood.com.br"
  },

  /* Taxa de entrega e frete grátis (em reais). */
  deliveryFee: 7.0,
  freeDeliveryFrom: 99.0,

  /* Pedido mínimo para delivery (0 = sem mínimo). */
  minimumOrder: 25.0,

  /* Tempo médio exibido ao cliente. */
  deliveryTime: "35–50 min",

  /* Cupons ativos: código -> { type: "percent" | "fixed", value, minimo } */
  coupons: {
    BRASA10: { type: "percent", value: 10, min: 50, label: "10% OFF em pedidos acima de R$ 50" },
    PRIMEIRA77: { type: "fixed", value: 15, min: 70, label: "R$ 15 OFF na primeira compra acima de R$ 70" }
  },

  /* Horário de funcionamento. Dias: 0 = domingo ... 6 = sábado.
     null = fechado. Horários que passam da meia-noite são aceitos (ex.: "18:00"–"01:00"). */
  hours: {
    0: ["18:00", "23:30"],
    1: null,
    2: ["18:00", "23:30"],
    3: ["18:00", "23:30"],
    4: ["18:00", "23:30"],
    5: ["18:00", "01:00"],
    6: ["17:00", "01:00"]
  }
};
