/* =========================================================================
   BRASA 77 BURGER — CARDÁPIO
   -------------------------------------------------------------------------
   Cada produto:
     id          identificador único (não repetir)
     category    chave de uma categoria em BRASA.categories
     name        nome do produto
     description ingredientes
     price       preço atual em reais
     oldPrice    (opcional) preço antigo -> o produto aparece em "Promoções"
     badge       (opcional) selo do card ("MAIS VENDIDO", "NOVO", "PICANTE"...)
     bestSeller  (opcional) true -> aparece em "Mais vendidos"
     image       foto do produto (URL ou caminho local, ex.: "assets/img/fotos/classic.jpg")
     art         ilustração usada se a foto não carregar
     serves      (opcional) texto curto extra (ex.: "Serve 4 pessoas")
   ========================================================================= */
window.BRASA = window.BRASA || {};

(function () {
  var U = function (id) {
    return "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&w=800&q=70";
  };

  BRASA.categories = [
    { id: "smash", label: "Smash Burgers", icon: "flame" },
    { id: "artesanal", label: "Burgers Artesanais", icon: "burger" },
    { id: "combos", label: "Combos", icon: "combo" },
    { id: "batatas", label: "Batatas Fritas", icon: "fries" },
    { id: "bebidas", label: "Bebidas", icon: "drink" },
    { id: "sobremesas", label: "Sobremesas", icon: "dessert" }
  ];

  BRASA.products = [
    /* ------------------------------ SMASH ------------------------------ */
    {
      id: "brasa-classic",
      category: "smash",
      name: "Brasa Classic",
      description: "Pão brioche selado na manteiga, smash 90 g de blend bovino, queijo cheddar inglês, picles da casa, cebola roxa e molho Brasa 77.",
      price: 26.9,
      badge: "MAIS VENDIDO",
      bestSeller: true,
      image: U("1568901346375-23c9450c58cd"),
      art: "burger"
    },
    {
      id: "double-fire",
      category: "smash",
      name: "Double Fire",
      description: "Dois smash de 90 g, duplo cheddar, jalapeño grelhado, cebola caramelizada na cerveja e maionese de pimenta defumada.",
      price: 31.9,
      oldPrice: 36.9,
      badge: "PICANTE",
      bestSeller: true,
      image: U("1550547660-d9450f859349"),
      art: "burger"
    },
    {
      id: "triple-smash",
      category: "smash",
      name: "Triple Smash",
      description: "Três smash de 90 g com crosta caramelizada, triplo queijo prato, bacon em tiras, cebola na chapa e molho especial no brioche.",
      price: 42.9,
      image: U("1586190848861-99aa4a171e90"),
      art: "burger"
    },
    {
      id: "smash-salad",
      category: "smash",
      name: "Smash Salad",
      description: "Smash 90 g, queijo prato, alface americana, tomate, cebola roxa e maionese verde de ervas no pão de batata.",
      price: 25.9,
      image: U("1572802419224-296b0aeee0d9"),
      art: "burger"
    },

    /* ---------------------------- ARTESANAIS ---------------------------- */
    {
      id: "bacon-explosion",
      category: "artesanal",
      name: "Bacon Explosion",
      description: "Burger 180 g na brasa, cheddar cremoso, bacon crocante em dobro, geleia de bacon artesanal e onion crispy no brioche.",
      price: 38.9,
      badge: "FAVORITO",
      bestSeller: true,
      image: U("1553979459-d2229ba7433b"),
      art: "burger"
    },
    {
      id: "cheddar-supreme",
      category: "artesanal",
      name: "Cheddar Supreme",
      description: "Burger 180 g, cascata de cheddar cremoso, cheddar inglês fatiado, cebola caramelizada e picles no pão australiano.",
      price: 36.9,
      oldPrice: 42.9,
      bestSeller: true,
      image: U("1594212699903-ec8a3eca50f5"),
      art: "burger"
    },
    {
      id: "texas-bbq",
      category: "artesanal",
      name: "Texas BBQ",
      description: "Burger 180 g defumado, costela desfiada, queijo prato, anéis de cebola empanados e barbecue artesanal de rapadura.",
      price: 42.9,
      image: U("1606755962773-d324e0a13086"),
      art: "burger"
    },
    {
      id: "crispy-chicken",
      category: "artesanal",
      name: "Crispy Chicken",
      description: "Sobrecoxa empanada na farinha panko, crocante por fora e suculenta por dentro, alface, tomate, picles e maionese de alho.",
      price: 33.9,
      badge: "NOVO",
      image: U("1615297928064-24977384d0da"),
      art: "chicken"
    },
    {
      id: "brasa-monster",
      category: "artesanal",
      name: "Brasa Monster",
      description: "Dois burgers de 180 g, quatro fatias de cheddar, bacon, ovo, cebola caramelizada, onion rings e molho Brasa 77. Para quem tem fome de verdade.",
      price: 56.9,
      badge: "GIGANTE",
      image: U("1571091718767-18b5b1457add"),
      art: "burger"
    },
    {
      id: "brasa-veggie",
      category: "artesanal",
      name: "Brasa Veggie",
      description: "Burger de grão-de-bico e cogumelos na brasa, queijo coalho grelhado, rúcula, tomate confit e maionese de páprica.",
      price: 34.9,
      image: U("1525059696034-4967a8e1dca2"),
      art: "burger"
    },

    /* ------------------------------ COMBOS ------------------------------ */
    {
      id: "combo-brasa",
      category: "combos",
      name: "Combo Brasa",
      description: "Brasa Classic + batata frita média + refrigerante lata 350 ml.",
      price: 39.9,
      oldPrice: 50.8,
      badge: "ECONOMIZE R$ 10,90",
      bestSeller: true,
      image: U("1561758033-d89a9ad46330"),
      art: "combo"
    },
    {
      id: "combo-fire",
      category: "combos",
      name: "Combo Double Fire",
      description: "Double Fire + fritas cheddar & bacon + refrigerante lata 350 ml.",
      price: 59.9,
      oldPrice: 70.8,
      image: U("1555939594-58d7cb561ad1"),
      art: "combo"
    },
    {
      id: "combo-casal",
      category: "combos",
      name: "Combo Casal",
      description: "2 burgers artesanais à escolha na observação (Bacon Explosion, Cheddar Supreme ou Crispy Chicken) + batata grande + 2 refrigerantes lata.",
      price: 94.9,
      oldPrice: 112.6,
      serves: "Serve 2 pessoas",
      image: U("1603064752734-4c48eff53d05"),
      art: "combo"
    },
    {
      id: "combo-familia",
      category: "combos",
      name: "Combo Família",
      description: "4 Brasa Classic + 2 batatas grandes + onion rings + refrigerante 2 litros.",
      price: 149.9,
      oldPrice: 179.4,
      badge: "SERVE 4",
      serves: "Serve 4 pessoas",
      image: U("1551782450-a2132b4ba21d"),
      art: "combo"
    },

    /* ------------------------------ BATATAS ----------------------------- */
    {
      id: "fritas-classica",
      category: "batatas",
      name: "Fritas Clássica",
      description: "Batata rústica com casca, crocante, finalizada com sal de parrilla e alecrim. Acompanha maionese da casa. (300 g)",
      price: 18.9,
      image: U("1573080496219-bb080dd4f877"),
      art: "fries"
    },
    {
      id: "fritas-cheddar-bacon",
      category: "batatas",
      name: "Fritas Cheddar & Bacon",
      description: "Batata frita coberta com cheddar cremoso, bacon crocante em cubos e cebolinha. (400 g)",
      price: 29.9,
      badge: "PARA DIVIDIR",
      bestSeller: true,
      image: U("1630384060421-cb20d0e0649d"),
      art: "fries"
    },
    {
      id: "onion-rings",
      category: "batatas",
      name: "Onion Rings",
      description: "Anéis de cebola empanados na cerveja, servidos com barbecue artesanal. (12 unidades)",
      price: 22.9,
      oldPrice: 26.9,
      image: U("1639024471283-03518883512d"),
      art: "fries"
    },

    /* ------------------------------ BEBIDAS ----------------------------- */
    {
      id: "refrigerante-lata",
      category: "bebidas",
      name: "Refrigerante Lata",
      description: "Cola, cola zero, guaraná ou laranja — informe o sabor na observação do pedido. (350 ml)",
      price: 7.5,
      image: U("1622483767028-3f66f32aef97"),
      art: "drink"
    },
    {
      id: "refrigerante-2l",
      category: "bebidas",
      name: "Refrigerante 2 Litros",
      description: "Cola, guaraná ou laranja — informe o sabor na observação do pedido.",
      price: 15.9,
      image: U("1581636625402-29b2a704ef13"),
      art: "drink"
    },
    {
      id: "limonada-brasa",
      category: "bebidas",
      name: "Limonada da Casa",
      description: "Limão-taiti espremido na hora, hortelã fresca e um toque de gengibre. (500 ml)",
      price: 12.9,
      image: U("1621263764928-df1444c5e859"),
      art: "drink"
    },
    {
      id: "milkshake-ovomaltine",
      category: "bebidas",
      name: "Milkshake Crocante",
      description: "Sorvete de baunilha batido com leite e flocos crocantes de malte, finalizado com chantilly. (400 ml)",
      price: 21.9,
      badge: "NOVO",
      image: U("1572490122747-3968b75cc699"),
      art: "shake"
    },

    /* ---------------------------- SOBREMESAS ---------------------------- */
    {
      id: "brownie-brasa",
      category: "sobremesas",
      name: "Brownie na Brasa",
      description: "Brownie de chocolate meio amargo aquecido, bola de sorvete de creme e calda quente de chocolate.",
      price: 19.9,
      bestSeller: true,
      image: U("1606313564200-e75d5e30476c"),
      art: "dessert"
    },
    {
      id: "sundae-doce-leite",
      category: "sobremesas",
      name: "Sundae Doce de Leite",
      description: "Sorvete de creme, doce de leite artesanal, farofa de amendoim caramelizado e chantilly.",
      price: 16.9,
      oldPrice: 19.9,
      image: U("1563805042-7684c019e1cb"),
      art: "dessert"
    },
    {
      id: "churros-bites",
      category: "sobremesas",
      name: "Churros Bites",
      description: "10 mini churros crocantes com açúcar e canela, acompanhados de doce de leite para mergulhar.",
      price: 17.9,
      image: U("1624371414361-e670edf4898d"),
      art: "dessert"
    }
  ];

  BRASA.reviews = [
    { name: "Mariana Lopes", place: "Pinheiros", rating: 5, date: "há 2 dias", text: "O Bacon Explosion é surreal. Chegou quentinho, o pão estava macio e o bacon crocante de verdade. Virou nosso pedido de sexta." },
    { name: "Rafael Tavares", place: "Vila Madalena", rating: 5, date: "há 1 semana", text: "Melhor smash que comi em São Paulo. A crosta da carne no Double Fire faz toda a diferença, e o molho apimentado é na medida." },
    { name: "Juliana Mendes", place: "Perdizes", rating: 4, date: "há 1 semana", text: "Pedimos o Combo Família e serviu todo mundo com sobra. Entrega chegou em 40 minutos. Só queria mais sachês de maionese!" },
    { name: "Carlos Eduardo", place: "Butantã", rating: 5, date: "há 2 semanas", text: "Atendimento pelo WhatsApp super rápido e o Texas BBQ é absurdo de bom. A costela desfiada derrete. Recomendo demais." },
    { name: "Beatriz Sampaio", place: "Sumaré", rating: 5, date: "há 3 semanas", text: "Fui conhecer a loja e voltei no dia seguinte. Fritas cheddar & bacon são obrigatórias. Ambiente lindo e equipe muito atenciosa." },
    { name: "Thiago Rocha", place: "Lapa", rating: 5, date: "há 1 mês", text: "O Crispy Chicken é crocante de verdade, nada de frango murcho. E o brownie na brasa fechou a noite com chave de ouro." }
  ];
})();
