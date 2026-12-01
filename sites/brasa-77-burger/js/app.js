/* =========================================================================
   App: renderização das seções, navegação, cardápio, carrinho e animações
   ========================================================================= */
window.BRASA = window.BRASA || {};

BRASA.app = (function () {
  var u = BRASA.utils;
  var ui = BRASA.ui;
  var cfg = BRASA.config;
  var cart = BRASA.cart;
  var layers = BRASA.layers;
  var $ = u.$, $$ = u.$$;
  var reduced = u.prefersReducedMotion();

  /* ===================================================================
     NAVEGAÇÃO
     =================================================================== */
  var header = $("#header");
  var nav = $("#nav");
  var menuBtn = $("#menuBtn");

  function headerOffset() {
    return header.getBoundingClientRect().height + 8;
  }

  function scrollToHash(hash) {
    if (!hash || hash === "#") return;
    var target = document.querySelector(hash);
    if (!target) return;
    var y = hash === "#inicio" ? 0 : target.getBoundingClientRect().top + window.pageYOffset - headerOffset();
    window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
    if (history.replaceState) history.replaceState(null, "", hash);
  }

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    menuBtn.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    document.body.classList.toggle("menu-open", open);
  }
  menuBtn.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });

  /* Links internos com rolagem suave e compensação do header fixo */
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var hash = a.getAttribute("href");
    if (hash.length < 2) return;
    e.preventDefault();
    setMenu(false);
    if (layers.top()) layers.close(layers.top());
    scrollToHash(hash);
  });

  /* Botões com data-go (ex.: "Continuar comprando") */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-go]");
    if (!b || b.tagName === "A") return;
    var hash = b.getAttribute("data-go");
    if (layers.top()) layers.close(layers.top());
    setTimeout(function () { scrollToHash(hash); }, 80);
  });

  /* Header compacto ao rolar + botão topo + link ativo */
  var toTop = $("#toTop");
  var sections = $$("main section[id]");
  var navLinks = $$(".nav__link");
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.pageYOffset;
    header.classList.toggle("is-scrolled", y > 30);
    toTop.classList.toggle("is-on", y > 900);

    var mark = y + headerOffset() + window.innerHeight * 0.25;
    var active = "inicio";
    sections.forEach(function (s) { if (s.offsetTop <= mark) active = s.id; });
    if (active === "mais-vendidos" || active === "diferenciais") active = active === "mais-vendidos" ? "inicio" : "promocoes";
    navLinks.forEach(function (l) { l.classList.toggle("is-active", l.getAttribute("href") === "#" + active); });
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); });

  /* ===================================================================
     RENDERIZAÇÃO DAS SEÇÕES
     =================================================================== */
  var products = BRASA.products;

  $("#bestSellers").innerHTML = products.filter(function (p) { return p.bestSeller; }).slice(0, 6).map(ui.productCard).join("");

  /* Oferta da semana: maior desconto entre os combos em promoção */
  var deal = products.filter(function (p) { return p.oldPrice && p.category === "combos"; })
    .sort(function (a, b) { return (b.oldPrice - b.price) - (a.oldPrice - a.price); })[0];
  if (deal) {
    var off = Math.round((1 - deal.price / deal.oldPrice) * 100);
    $("#dealOfWeek").innerHTML =
      '<div class="deal__media">' + ui.productImage(deal, "deal__img") + '<span class="seal seal--lg">PROMOÇÃO</span></div>' +
      '<div class="deal__body"><span class="kicker">Oferta da semana</span>' +
        '<h3 class="deal__name">' + u.escapeHTML(deal.name) + "</h3>" +
        '<p class="deal__desc">' + u.escapeHTML(deal.description) + "</p>" +
        '<div class="deal__price"><s>' + u.money(deal.oldPrice) + "</s><strong>" + u.money(deal.price) + '</strong><span class="deal__off">-' + off + "%</span></div>" +
        '<div class="deal__timer" id="dealTimer" aria-label="Tempo restante da oferta"></div>' +
        '<button type="button" class="btn btn--primary btn--lg" data-add="' + deal.id + '">' + BRASA.icon("plus") + "<span>Quero esse combo</span></button>" +
      "</div>";
  }

  $("#promoGrid").innerHTML = products.filter(function (p) { return p.oldPrice && (!deal || p.id !== deal.id); }).map(ui.promoCard).join("");

  var features = [
    { icon: "meat", title: "Carne selecionada", text: "Blend próprio de acém, peito e costela, moído todos os dias na nossa cozinha." },
    { icon: "flame", title: "Preparado na hora", text: "Nada fica esperando: seu burger só vai pra chapa quando o pedido entra." },
    { icon: "leaf", title: "Ingredientes frescos", text: "Hortifrúti de produtores locais e pão brioche assado diariamente." },
    { icon: "bike", title: "Entrega rápida", text: "Embalagem térmica e entregadores próprios para chegar quente em até 50 min." },
    { icon: "hand", title: "Sabor artesanal", text: "Molhos, picles e geleia de bacon feitos à mão, com receitas da casa." },
    { icon: "crown", title: "Qualidade premium", text: "Queijos de verdade, bacon defumado em lenha e padrão de hamburgueria premiada." }
  ];
  $("#features").innerHTML = features.map(ui.featureCard).join("");

  $("#reviews").innerHTML = BRASA.reviews.map(ui.reviewCard).join("");
  $("#ratingStars").innerHTML = ui.stars(5);

  /* ===================================================================
     CARDÁPIO: abas + busca
     =================================================================== */
  var tabsEl = $("#menuTabs");
  var menuContent = $("#menuContent");
  var searchEl = $("#menuSearch");
  var activeCat = "todos";

  var tabs = [{ id: "todos", label: "Todos", icon: "sparkle" }].concat(BRASA.categories);
  tabsEl.innerHTML = tabs.map(function (c) {
    return '<button type="button" role="tab" class="tab' + (c.id === activeCat ? " is-active" : "") + '" data-cat="' + c.id +
      '" aria-selected="' + (c.id === activeCat) + '">' + BRASA.icon(c.icon) + "<span>" + c.label + "</span></button>";
  }).join("");

  function normalize(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function renderMenu() {
    var q = normalize(searchEl.value.trim());
    var cats = activeCat === "todos" ? BRASA.categories : BRASA.categories.filter(function (c) { return c.id === activeCat; });
    var html = "";
    var total = 0;
    cats.forEach(function (c) {
      var list = products.filter(function (p) {
        return p.category === c.id && (!q || normalize(p.name + " " + p.description).indexOf(q) > -1);
      });
      if (!list.length) return;
      total += list.length;
      html += '<section class="menu-cat" aria-labelledby="cat-' + c.id + '">' +
        '<h3 class="menu-cat__title" id="cat-' + c.id + '">' + BRASA.icon(c.icon) + c.label + "<small>" + list.length + (list.length > 1 ? " opções" : " opção") + "</small></h3>" +
        '<div class="grid grid--products">' + list.map(ui.productCard).join("") + "</div></section>";
    });
    if (!total) {
      html = '<div class="no-results"><img src="assets/img/art-fries.svg" alt="" width="160" height="120"><h3>Nada encontrado para “' +
        u.escapeHTML(searchEl.value.trim()) + '”</h3><p>Tente outro ingrediente ou veja todas as categorias.</p>' +
        '<button type="button" class="btn btn--outline" id="clearSearch">Limpar busca</button></div>';
    }
    menuContent.innerHTML = html;
    afterRender(menuContent, true);
  }

  tabsEl.addEventListener("click", function (e) {
    var b = e.target.closest(".tab");
    if (!b) return;
    activeCat = b.dataset.cat;
    $$(".tab", tabsEl).forEach(function (t) {
      var on = t === b;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
    });
    b.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest", inline: "center" });
    renderMenu();
    var top = $("#menuBar").getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) scrollToHash("#cardapio");
  });

  var searchTimer;
  searchEl.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderMenu, 140);
  });
  menuContent.addEventListener("click", function (e) {
    if (e.target.closest("#clearSearch")) {
      searchEl.value = "";
      renderMenu();
      searchEl.focus();
    }
  });

  /* ===================================================================
     CARRINHO
     =================================================================== */
  var drawer = $("#cartDrawer");
  var cartBtn = $("#cartBtn");

  function openCart() { layers.open(drawer); }
  function closeCart() { layers.close(drawer); }
  cartBtn.addEventListener("click", openCart);
  $("#cartBar").addEventListener("click", openCart);
  drawer.addEventListener("layer:dismiss", closeCart);
  $$("[data-close-cart]", drawer).forEach(function (b) { b.addEventListener("click", closeCart); });

  /* Adicionar ao carrinho (delegado — vale para qualquer botão data-add) */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-add]");
    if (!b) return;
    var id = b.getAttribute("data-add");
    var p = cart.product(id);
    if (!p) return;
    cart.add(id, 1);
    flyToCart(b.closest("[data-product]") || b);
    if (b.classList.contains("btn--add")) {
      b.classList.add("is-added");
      var label = b.querySelector("span");
      var old = label ? label.textContent : "";
      if (label && !b.dataset.label) b.dataset.label = old;
      if (label) label.textContent = "Adicionado!";
      clearTimeout(b._t);
      b._t = setTimeout(function () {
        b.classList.remove("is-added");
        if (label) label.textContent = b.dataset.label;
      }, 1200);
    }
    layers.toast(p.name + " adicionado ao carrinho", "", {
      action: { label: "Ver carrinho", onClick: openCart }
    });
  });

  /* Ações dentro do carrinho */
  $("#cartLines").addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-inc]"))) cart.increment(t.getAttribute("data-inc"));
    else if ((t = e.target.closest("[data-dec]"))) {
      var id = t.getAttribute("data-dec");
      if (cart.qtyOf(id) === 1) removeWithUndo(id);
      else cart.decrement(id);
    } else if ((t = e.target.closest("[data-remove]"))) removeWithUndo(t.getAttribute("data-remove"));
  });

  function removeWithUndo(id) {
    var qty = cart.qtyOf(id);
    var p = cart.product(id);
    var li = $('[data-line="' + id + '"]');
    var done = function () {
      cart.remove(id);
      layers.toast(p.name + " removido", "info", { action: { label: "Desfazer", onClick: function () { cart.add(id, qty); } }, duration: 4000 });
    };
    if (li && !reduced) {
      li.classList.add("is-leaving");
      setTimeout(done, 220);
    } else done();
  }

  $("#clearCart").addEventListener("click", function () {
    var snapshot = cart.summary().lines.map(function (l) { return { id: l.id, qty: l.qty }; });
    if (!snapshot.length) return;
    cart.clear();
    layers.toast("Carrinho esvaziado", "info", {
      duration: 4500,
      action: { label: "Desfazer", onClick: function () { snapshot.forEach(function (s) { cart.add(s.id, s.qty); }); } }
    });
  });

  $("#couponForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("#couponInput");
    var res = cart.applyCoupon(input.value);
    if (res.ok) {
      input.value = "";
      layers.toast("Cupom aplicado!");
    } else {
      var msg = $("#couponMsg");
      msg.textContent = res.message;
      msg.className = "coupon-msg is-err";
    }
  });

  $("#checkoutBtn").addEventListener("click", function () {
    closeCart();
    setTimeout(BRASA.checkout.open, 120);
  });

  /* Renderização reativa do carrinho */
  var lastCount = null;
  cart.subscribe(function (s, ev) {
    var count = $("#cartCount");
    count.hidden = s.count === 0;
    count.textContent = s.count > 99 ? "99+" : s.count;
    $("#cartBtnTotal").textContent = u.money(s.total);
    cartBtn.setAttribute("aria-label", "Abrir carrinho, " + s.count + (s.count === 1 ? " item" : " itens"));
    if (lastCount !== null && s.count > lastCount && !reduced) {
      cartBtn.classList.remove("bump");
      void cartBtn.offsetWidth;
      cartBtn.classList.add("bump");
    }
    lastCount = s.count;

    var bar = $("#cartBar");
    bar.hidden = s.count === 0;
    $("#cartBarCount").textContent = s.count;
    $("#cartBarTotal").textContent = u.money(s.total);
    document.body.classList.toggle("has-cart", s.count > 0);

    var empty = s.count === 0;
    $("#cartEmpty").hidden = !empty;
    $("#cartFoot").hidden = empty;
    $("#cartLines").innerHTML = s.lines.map(ui.cartLine).join("");
    ui.bindImageFallback($("#cartLines"));

    var meter = $("#freeMeter");
    if (empty) meter.innerHTML = "";
    else {
      var pct = s.freeDelivery ? 100 : Math.max(4, Math.min(100, ((cfg.freeDeliveryFrom - s.missingForFree) / cfg.freeDeliveryFrom) * 100));
      meter.innerHTML = '<p>' + (s.freeDelivery
        ? BRASA.icon("check") + "<b>Parabéns!</b> Você ganhou <b>entrega grátis</b>."
        : BRASA.icon("bike") + "Faltam <b>" + u.money(s.missingForFree) + "</b> para ganhar entrega grátis.") +
        '</p><div class="free-meter__bar"><i style="width:' + pct + '%"></i></div>';
    }

    $("#cartTotals").innerHTML = ui.totalsRows(s);

    var msg = $("#couponMsg");
    if (s.pendingCoupon) {
      msg.textContent = "Cupom " + s.pendingCoupon + " exige pedido mínimo de " + u.money(cfg.coupons[s.pendingCoupon].min) + ". Ele volta a valer quando você atingir o valor.";
      msg.className = "coupon-msg is-err";
    } else if (s.coupon) {
      msg.innerHTML = "Cupom <b>" + s.coupon + "</b> aplicado: " + u.escapeHTML(cfg.coupons[s.coupon].label) + '. <button type="button" class="link-btn" id="removeCoupon">Remover</button>';
      msg.className = "coupon-msg is-ok";
    } else if (ev.type !== "init") {
      msg.textContent = "";
      msg.className = "coupon-msg";
    }

    var warn = $("#minWarn");
    warn.hidden = !s.belowMinimum;
    if (s.belowMinimum) warn.textContent = "Pedido mínimo para entrega: " + u.money(cfg.minimumOrder) + ". Faltam " + u.money(cfg.minimumOrder - s.subtotal) + ".";
    $("#checkoutBtn").disabled = s.belowMinimum;

    /* Indicador "no carrinho" nos cards */
    $$("[data-incart]").forEach(function (el) {
      var q = cart.qtyOf(el.getAttribute("data-incart"));
      el.hidden = q === 0;
      el.textContent = q + " no carrinho";
    });
  });

  $("#couponMsg").addEventListener("click", function (e) {
    if (e.target.id === "removeCoupon") {
      cart.removeCoupon();
      layers.toast("Cupom removido", "info");
    }
  });

  /* Animação: miniatura "voando" até o carrinho */
  function flyToCart(source) {
    if (reduced || !source) return;
    var img = source.querySelector("img");
    var target = window.innerWidth < 760 && !$("#cartBar").hidden ? $("#cartBar") : cartBtn;
    if (!img || !target) return;
    var a = img.getBoundingClientRect();
    var b = target.getBoundingClientRect();
    if (!a.width) return;
    var ghost = img.cloneNode();
    ghost.removeAttribute("loading");
    ghost.className = "fly";
    var size = Math.min(110, a.width);
    ghost.style.cssText = "left:" + (a.left + a.width / 2 - size / 2) + "px;top:" + (a.top + a.height / 2 - size / 2) + "px;width:" + size + "px;height:" + size + "px;";
    document.body.appendChild(ghost);
    requestAnimationFrame(function () {
      var dx = b.left + b.width / 2 - (a.left + a.width / 2);
      var dy = b.top + b.height / 2 - (a.top + a.height / 2);
      ghost.style.transform = "translate(" + dx + "px," + dy + "px) scale(.2)";
      ghost.style.opacity = ".4";
    });
    setTimeout(function () { ghost.remove(); }, 750);
  }

  /* Copiar cupom */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (!b) return;
    var code = b.getAttribute("data-copy");
    layers.copy(code).then(function (ok) {
      layers.toast(ok ? "Cupom " + code + " copiado! Cole no carrinho." : "Cupom: " + code, ok ? "" : "info");
    });
  });

  /* ===================================================================
     CONTATO, RODAPÉ E STATUS
     =================================================================== */
  var whatsHello = BRASA.whatsapp.link("Olá, BRASA 77! Gostaria de fazer um pedido.");
  $("#ctaWhats").href = whatsHello;

  var social = [
    { key: "instagram", label: "Instagram", url: cfg.social.instagram },
    { key: "whatsapp", label: "WhatsApp", url: whatsHello },
    { key: "facebook", label: "Facebook", url: cfg.social.facebook },
    { key: "tiktok", label: "TikTok", url: cfg.social.tiktok }
  ];
  $("#socials").innerHTML = social.map(function (s) {
    return '<a class="social" href="' + u.escapeHTML(s.url) + '" target="_blank" rel="noopener" aria-label="' + s.label + '">' + BRASA.icon(s.key) + "</a>";
  }).join("");

  var dayNames = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  var today = new Date().getDay();
  $("#hoursList").innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (d) {
    var h = cfg.hours[d];
    return '<li class="' + (d === today ? "is-today" : "") + '"><span>' + dayNames[d] + "</span><span>" + (h ? h[0] + " – " + h[1] : "Fechado") + "</span></li>";
  }).join("");

  var addr = cfg.address;
  $("#footerAddress").innerHTML = u.escapeHTML(addr.street) + "<br>" + u.escapeHTML(addr.district) + " · " + u.escapeHTML(addr.city) + "<br>CEP " + u.escapeHTML(addr.zip);
  $("#mapLink").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(addr.street + ", " + addr.district + ", " + addr.city);

  $("#contactList").innerHTML =
    '<li><a href="' + whatsHello + '" target="_blank" rel="noopener">' + BRASA.icon("whatsapp") + cfg.phoneDisplay + "</a></li>" +
    '<li><a href="tel:+' + u.onlyDigits(cfg.whatsappNumber) + '">' + BRASA.icon("phone") + "Ligar para a loja</a></li>" +
    '<li><a href="mailto:' + cfg.email + '">' + BRASA.icon("mail") + cfg.email + "</a></li>" +
    '<li><a href="' + cfg.social.instagram + '" target="_blank" rel="noopener">' + BRASA.icon("instagram") + "@brasa77burger</a></li>";

  $("#year").textContent = new Date().getFullYear();
  $("#freeFromLabel").textContent = u.money(cfg.freeDeliveryFrom);
  $("#topDelivery").innerHTML = BRASA.icon("clock") + "Entrega em " + cfg.deliveryTime;
  $("#topFree").innerHTML = BRASA.icon("bike") + "Frete grátis acima de " + u.money(cfg.freeDeliveryFrom);

  function updateStatus() {
    var st = u.storeStatus();
    var el = $("#storeStatus");
    el.classList.toggle("is-open", st.open);
    el.classList.toggle("is-closed", !st.open);
    el.querySelector("span").textContent = st.open
      ? "Aberto agora · até " + st.closesAt
      : "Fechado agora" + (st.opensAt ? " · abre " + st.opensDay + " às " + st.opensAt : "") + " · agende seu pedido";
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* Contagem regressiva da oferta: termina à meia-noite de domingo */
  function updateTimer() {
    var el = $("#dealTimer");
    if (!el) return;
    var now = new Date();
    var end = new Date(now);
    end.setDate(now.getDate() + ((7 - now.getDay()) % 7 || 7));
    end.setHours(0, 0, 0, 0);
    var diff = Math.max(0, end - now);
    var d = Math.floor(diff / 864e5), h = Math.floor(diff / 36e5) % 24, m = Math.floor(diff / 6e4) % 60, s = Math.floor(diff / 1e3) % 60;
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    el.innerHTML = "<span>Termina em</span>" +
      [[d, "dias"], [h, "horas"], [m, "min"], [s, "seg"]].map(function (x) {
        return "<b>" + pad(x[0]) + "<small>" + x[1] + "</small></b>";
      }).join("");
  }
  updateTimer();
  setInterval(updateTimer, 1000);

  /* ===================================================================
     ANIMAÇÕES DE ENTRADA, CONTADORES E PARTÍCULAS
     =================================================================== */
  var io = "IntersectionObserver" in window && !reduced
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })
    : null;

  function afterRender(root, immediate) {
    ui.bindImageFallback(root);
    $$(".reveal:not(.is-in)", root).forEach(function (el, i) {
      if (!io || immediate) {
        if (immediate && io) {
          el.style.setProperty("--d", Math.min(i, 8) * 40 + "ms");
          requestAnimationFrame(function () { el.classList.add("is-in"); });
        } else el.classList.add("is-in");
      } else io.observe(el);
    });
    /* Atualiza indicadores "no carrinho" de cards recém-criados */
    $$("[data-incart]", root).forEach(function (el) {
      var q = cart.qtyOf(el.getAttribute("data-incart"));
      el.hidden = q === 0;
      el.textContent = q + " no carrinho";
    });
  }

  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    var fmt = function (n) { return n >= 1000 ? Math.round(n / 1000) + " mil" : String(n); };
    if (reduced) { el.textContent = (target >= 1000 ? "+" : "") + fmt(target); return; }
    var start = null, dur = 1400;
    function step(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target >= 1000 ? "+" : "") + fmt(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = $$("[data-count]");
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animateCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cio.observe(c); });
  } else counters.forEach(animateCount);

  /* Brasas subindo no hero */
  var embers = $(".hero__embers");
  if (embers && !reduced) {
    var html = "";
    for (var i = 0; i < 26; i++) {
      html += '<i style="left:' + (Math.random() * 100).toFixed(1) + "%;--s:" + (2 + Math.random() * 4).toFixed(1) + "px;--t:" +
        (6 + Math.random() * 8).toFixed(1) + "s;--dl:-" + (Math.random() * 12).toFixed(1) + "s;--x:" + (Math.random() * 80 - 40).toFixed(0) + 'px"></i>';
    }
    embers.innerHTML = html;
  }

  /* Primeira renderização */
  renderMenu();
  afterRender(document);
  onScroll();
  document.documentElement.classList.add("is-ready");

  /* Hash inicial (ex.: link compartilhado para #cardapio) */
  if (location.hash && location.hash.length > 1 && document.querySelector(location.hash)) {
    setTimeout(function () { scrollToHash(location.hash); }, 150);
  }

  return { openCart: openCart, closeCart: closeCart, scrollToHash: scrollToHash };
})();
