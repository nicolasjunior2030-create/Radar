/* =========================================================================
   Componentes reutilizáveis (funções que retornam HTML)
   ========================================================================= */
window.BRASA = window.BRASA || {};

BRASA.ui = (function () {
  var u = BRASA.utils;
  var esc = u.escapeHTML;
  var icon = BRASA.icon;

  function artSrc(p) { return "assets/img/art-" + (p.art || "burger") + ".svg"; }

  /* Imagem com fallback automático para ilustração local */
  function productImage(p, cls, eager) {
    return '<img class="' + (cls || "") + '" src="' + esc(p.image || artSrc(p)) + '" data-fallback="' + artSrc(p) +
      '" alt="' + esc(p.name) + '" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async" width="800" height="600">';
  }

  function discountPct(p) {
    return p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  }

  function price(p) {
    return '<div class="price">' +
      (p.oldPrice ? '<s class="price__old" aria-label="De ' + u.money(p.oldPrice) + '">' + u.money(p.oldPrice) + "</s>" : "") +
      '<strong class="price__now">' + (p.oldPrice ? '<span class="sr-only">Por </span>' : "") + u.money(p.price) + "</strong></div>";
  }

  function addButton(p, label) {
    return '<button type="button" class="btn btn--add" data-add="' + esc(p.id) + '">' +
      icon("plus") + "<span>" + (label || "Adicionar ao carrinho") + "</span></button>";
  }

  function productCard(p) {
    var badge = p.badge ? '<span class="badge">' + esc(p.badge) + "</span>" : "";
    var promo = p.oldPrice ? '<span class="seal seal--sm">-' + discountPct(p) + "%</span>" : "";
    return '<article class="card product reveal" data-product="' + esc(p.id) + '">' +
      '<div class="product__media">' + productImage(p, "product__img") + badge + promo +
        '<span class="in-cart" data-incart="' + esc(p.id) + '" hidden></span></div>' +
      '<div class="product__body">' +
        '<h3 class="product__name">' + esc(p.name) + "</h3>" +
        (p.serves ? '<p class="product__serves">' + icon("user") + esc(p.serves) + "</p>" : "") +
        '<p class="product__desc">' + esc(p.description) + "</p>" +
        '<div class="product__foot">' + price(p) + addButton(p) + "</div>" +
      "</div></article>";
  }

  function promoCard(p) {
    return '<article class="card promo reveal" data-product="' + esc(p.id) + '">' +
      '<div class="promo__media">' + productImage(p, "promo__img") +
        '<span class="seal">PROMOÇÃO</span><span class="promo__off">-' + discountPct(p) + "%</span>" +
        '<span class="in-cart" data-incart="' + esc(p.id) + '" hidden></span></div>' +
      '<div class="promo__body">' +
        '<h3 class="promo__name">' + esc(p.name) + "</h3>" +
        '<p class="promo__desc">' + esc(p.description) + "</p>" +
        '<div class="promo__foot">' + price(p) +
          '<span class="promo__save">Economize ' + u.money(p.oldPrice - p.price) + "</span></div>" +
        addButton(p, "Aproveitar oferta") +
      "</div></article>";
  }

  function featureCard(f, i) {
    return '<article class="feature reveal" style="--d:' + (i * 70) + 'ms">' +
      '<div class="feature__icon">' + icon(f.icon) + "</div>" +
      "<h3>" + esc(f.title) + "</h3><p>" + esc(f.text) + "</p></article>";
  }

  function stars(n) {
    var out = '<div class="stars" role="img" aria-label="Nota ' + n + ' de 5">';
    for (var i = 1; i <= 5; i++) out += '<span class="' + (i <= n ? "on" : "") + '">' + icon("star") + "</span>";
    return out + "</div>";
  }

  var avatarColors = ["#d7141a", "#ff6a13", "#ffc21a", "#b8341c", "#e8572a", "#9e0f14"];
  function reviewCard(r, i) {
    var initials = r.name.split(" ").map(function (s) { return s[0]; }).slice(0, 2).join("");
    return '<article class="review reveal" style="--d:' + (i % 3) * 80 + 'ms">' +
      '<div class="review__head"><span class="avatar" style="--c:' + avatarColors[i % avatarColors.length] + '" aria-hidden="true">' + esc(initials) + "</span>" +
      '<div><strong class="review__name">' + esc(r.name) + '</strong><span class="review__meta">' + esc(r.place) + " · " + esc(r.date) + "</span></div></div>" +
      stars(r.rating) +
      '<p class="review__text">“' + esc(r.text) + '”</p>' +
      '<span class="review__verified">' + icon("check") + "Pedido verificado</span></article>";
  }

  function cartLine(l) {
    var p = l.product;
    return '<li class="line" data-line="' + esc(p.id) + '">' +
      '<div class="line__media">' + productImage(p, "line__img") + "</div>" +
      '<div class="line__info"><strong class="line__name">' + esc(p.name) + "</strong>" +
        '<span class="line__unit">' + u.money(p.price) + " cada</span>" +
        '<div class="stepper" role="group" aria-label="Quantidade de ' + esc(p.name) + '">' +
          '<button type="button" class="stepper__btn" data-dec="' + esc(p.id) + '" aria-label="Diminuir">' + icon("minus") + "</button>" +
          '<output class="stepper__val" aria-live="polite">' + l.qty + "</output>" +
          '<button type="button" class="stepper__btn" data-inc="' + esc(p.id) + '" aria-label="Aumentar">' + icon("plus") + "</button>" +
        "</div></div>" +
      '<div class="line__side"><strong class="line__total">' + u.money(l.total) + "</strong>" +
        '<button type="button" class="line__remove" data-remove="' + esc(p.id) + '" aria-label="Remover ' + esc(p.name) + '">' + icon("trash") + "<span>Remover</span></button></div>" +
      "</li>";
  }

  function totalsRows(s, opts) {
    opts = opts || {};
    var rows = '<div class="totals__row"><span>Subtotal (' + s.count + (s.count === 1 ? " item" : " itens") + ")</span><span>" + u.money(s.subtotal) + "</span></div>";
    if (s.savings > 0) rows += '<div class="totals__row totals__row--save"><span>Você já economizou nas promoções</span><span>' + u.money(s.savings) + "</span></div>";
    if (s.coupon) rows += '<div class="totals__row totals__row--save"><span>Cupom ' + esc(s.coupon) + "</span><span>- " + u.money(s.discount) + "</span></div>";
    rows += '<div class="totals__row"><span>Taxa de entrega</span><span>' + (s.delivery === 0 ? '<b class="free">Grátis</b>' : u.money(s.delivery)) + "</span></div>";
    rows += '<div class="totals__row totals__row--total"><span>Total</span><span>' + u.money(s.total) + "</span></div>";
    return rows;
  }

  /* Liga o fallback de imagem em qualquer <img data-fallback> dentro de root */
  function bindImageFallback(root) {
    u.$$("img[data-fallback]", root).forEach(function (img) {
      if (img.dataset.fbBound) return;
      img.dataset.fbBound = "1";
      var swap = function () {
        if (img.dataset.fbDone) return;
        img.dataset.fbDone = "1";
        img.src = img.dataset.fallback;
        img.classList.add("is-art");
      };
      img.addEventListener("error", swap);
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) swap();
    });
  }

  return {
    productCard: productCard,
    promoCard: promoCard,
    featureCard: featureCard,
    reviewCard: reviewCard,
    stars: stars,
    cartLine: cartLine,
    totalsRows: totalsRows,
    productImage: productImage,
    bindImageFallback: bindImageFallback
  };
})();
