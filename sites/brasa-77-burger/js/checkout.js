/* =========================================================================
   Checkout: formulário, validação, resumo e envio pelo WhatsApp
   ========================================================================= */
window.BRASA = window.BRASA || {};

BRASA.checkout = (function () {
  var u = BRASA.utils;
  var cfg = BRASA.config;
  var cart = BRASA.cart;
  var ui = BRASA.ui;
  var layers = BRASA.layers;
  var $ = u.$;

  var CUSTOMER_KEY = "brasa77.customer.v1";

  var modal = $("#checkout");
  var form = $("#checkoutForm");
  var steps = u.$$("[data-step]", modal);
  var stepInd = u.$$("[data-step-ind]", modal);
  var current = 1;
  var order = null;

  var f = {
    name: $("#fName"), phone: $("#fPhone"), street: $("#fStreet"), number: $("#fNumber"),
    complement: $("#fComplement"), district: $("#fDistrict"), reference: $("#fReference"),
    change: $("#fChange"), notes: $("#fNotes"), remember: $("#fRemember")
  };

  $("#pixKey").textContent = cfg.pixKey;
  $("#etaText").textContent = cfg.deliveryTime;

  /* ---------------- Passos ---------------- */
  function goStep(n) {
    current = n;
    steps.forEach(function (s) { s.hidden = Number(s.dataset.step) !== n; });
    stepInd.forEach(function (s) {
      var i = Number(s.dataset.stepInd);
      s.classList.toggle("is-active", i === n);
      s.classList.toggle("is-done", i < n);
    });
    $("#checkoutBack").setAttribute("aria-label", n === 1 ? "Voltar ao carrinho" : "Voltar");
    $("#checkoutBack").hidden = n === 3;
    modal.querySelector(".modal__panel").scrollTop = 0;
    var body = steps[n - 1];
    if (body) body.scrollTop = 0;
  }

  function open() {
    var s = cart.summary();
    if (!s.count) {
      layers.toast("Adicione pelo menos um item para finalizar.", "error");
      return;
    }
    if (s.belowMinimum) {
      layers.toast("Pedido mínimo para entrega: " + u.money(cfg.minimumOrder) + ".", "error");
      return;
    }
    restoreCustomer();
    renderMini();
    goStep(1);
    layers.open(modal);
  }

  function close() { layers.close(modal); }

  modal.addEventListener("layer:dismiss", close);
  u.$$("[data-close-checkout]", modal).forEach(function (b) { b.addEventListener("click", close); });

  $("#checkoutBack").addEventListener("click", function () {
    if (current === 2) return goStep(1);
    close();
    BRASA.app.openCart();
  });
  $("#editOrder").addEventListener("click", function () { goStep(1); });

  /* ---------------- Resumo lateral ---------------- */
  function renderMini() {
    var s = cart.summary();
    $("#miniLines").innerHTML = s.lines.map(function (l) {
      return "<li><span><b>" + l.qty + "x</b> " + u.escapeHTML(l.product.name) + "</span><span>" + u.money(l.total) + "</span></li>";
    }).join("");
    $("#miniTotals").innerHTML = ui.totalsRows(s);
    updateChangeHint();
  }
  cart.subscribe(function () { if (modal.classList.contains("is-open") && current === 1) renderMini(); });

  /* ---------------- Máscaras ---------------- */
  f.phone.addEventListener("input", function () {
    f.phone.value = u.maskPhone(f.phone.value);
  });
  f.change.addEventListener("input", function () {
    f.change.value = u.maskMoney(f.change.value);
    updateChangeHint();
  });
  f.number.addEventListener("input", function () {
    f.number.value = f.number.value.replace(/[^\dA-Za-z\s/-]/g, "");
  });

  /* ---------------- Pagamento ---------------- */
  function payMethod() {
    var r = form.querySelector('input[name="payment"]:checked');
    return r ? r.value : "";
  }
  function needsChange() {
    var r = form.querySelector('input[name="needChange"]:checked');
    return r && r.value === "sim";
  }
  function syncPayment() {
    var m = payMethod();
    $("#payPix").hidden = m !== "pix";
    $("#payCash").hidden = m !== "dinheiro";
    $("#payCard").hidden = m !== "cartao";
    $("#changeField").hidden = !(m === "dinheiro" && needsChange());
    if (m) setError($("#payErr"), "");
  }
  function updateChangeHint() {
    var total = cart.summary().total;
    var v = u.parseMoney(f.change.value);
    var hint = $("#changeHint");
    if (!isNaN(v) && v > total) hint.textContent = "Levaremos " + u.money(v - total) + " de troco.";
    else hint.textContent = "Total do pedido: " + u.money(total) + ".";
  }
  form.addEventListener("change", function (e) {
    if (e.target.name === "payment" || e.target.name === "needChange") {
      syncPayment();
      if (e.target.name === "needChange" && needsChange()) setTimeout(function () { f.change.focus(); }, 50);
    }
  });

  $("#copyPix").addEventListener("click", function () {
    layers.copy(cfg.pixKey).then(function (ok) {
      layers.toast(ok ? "Chave Pix copiada!" : "Não foi possível copiar. Chave: " + cfg.pixKey, ok ? "" : "error");
    });
  });

  /* ---------------- Validação ---------------- */
  function fieldErr(input) {
    return input.closest(".field").querySelector(".err");
  }
  function setError(el, msg, input) {
    if (!el) return;
    el.textContent = msg;
    if (input) {
      input.classList.toggle("is-invalid", !!msg);
      input.setAttribute("aria-invalid", msg ? "true" : "false");
    }
  }

  var rules = {
    name: function (v) {
      v = v.trim();
      if (!v) return "Informe seu nome.";
      if (v.length < 3) return "Nome muito curto.";
      return "";
    },
    phone: function (v) {
      var d = u.onlyDigits(v);
      if (!d) return "Informe seu telefone.";
      if (d.length < 10 || d.length > 11) return "Telefone inválido. Use DDD + número.";
      return "";
    },
    street: function (v) { return v.trim().length < 3 ? "Informe o endereço de entrega." : ""; },
    number: function (v) { return !v.trim() ? "Informe o número (ou S/N)." : ""; },
    district: function (v) { return v.trim().length < 2 ? "Informe o bairro." : ""; }
  };

  function validateField(key) {
    var input = f[key];
    var msg = rules[key](input.value);
    setError(fieldErr(input), msg, input);
    return !msg;
  }

  Object.keys(rules).forEach(function (key) {
    f[key].addEventListener("blur", function () { if (f[key].value) validateField(key); });
    f[key].addEventListener("input", function () {
      if (f[key].classList.contains("is-invalid")) validateField(key);
    });
  });

  function validateAll() {
    var firstBad = null;
    Object.keys(rules).forEach(function (key) {
      if (!validateField(key) && !firstBad) firstBad = f[key];
    });

    var m = payMethod();
    if (!m) {
      setError($("#payErr"), "Escolha uma forma de pagamento.");
      if (!firstBad) firstBad = form.querySelector('input[name="payment"]');
    }

    if (m === "dinheiro" && needsChange()) {
      var v = u.parseMoney(f.change.value);
      var total = cart.summary().total;
      var msg = "";
      if (isNaN(v)) msg = "Informe para quanto precisa de troco.";
      else if (v <= total) msg = "O valor precisa ser maior que o total (" + u.money(total) + ").";
      setError(fieldErr(f.change), msg, f.change);
      if (msg && !firstBad) firstBad = f.change;
    } else {
      setError(fieldErr(f.change), "", f.change);
    }

    if (firstBad) {
      firstBad.focus({ preventScroll: true });
      firstBad.scrollIntoView({ behavior: u.prefersReducedMotion() ? "auto" : "smooth", block: "center" });
      layers.toast("Confira os campos destacados.", "error");
    }
    return !firstBad;
  }

  /* ---------------- Persistência dos dados do cliente ---------------- */
  var PERSIST = ["name", "phone", "street", "number", "complement", "district", "reference"];
  function saveCustomer() {
    if (!f.remember.checked) { u.storage.remove(CUSTOMER_KEY); return; }
    var data = {};
    PERSIST.forEach(function (k) { data[k] = f[k].value.trim(); });
    u.storage.set(CUSTOMER_KEY, data);
  }
  function restoreCustomer() {
    var data = u.storage.get(CUSTOMER_KEY, null);
    if (!data) return;
    PERSIST.forEach(function (k) { if (!f[k].value && data[k]) f[k].value = data[k]; });
  }

  /* ---------------- Passo 1 -> 2 ---------------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var s = cart.summary();
    if (!s.count) { close(); return; }
    if (!validateAll()) return;
    saveCustomer();

    var m = payMethod();
    var cardType = form.querySelector('input[name="cardType"]:checked');
    var now = new Date();
    order = {
      code: u.orderCode(),
      date: now.toLocaleDateString("pt-BR") + " às " + now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      totals: s,
      customer: {
        name: f.name.value.trim(),
        phone: f.phone.value.trim(),
        street: f.street.value.trim(),
        number: f.number.value.trim(),
        complement: f.complement.value.trim(),
        district: f.district.value.trim(),
        reference: f.reference.value.trim()
      },
      payment: {
        method: m,
        changeFor: m === "dinheiro" && needsChange() ? u.parseMoney(f.change.value) : null,
        cardType: cardType ? cardType.value : ""
      },
      notes: f.notes.value.trim()
    };
    order.message = BRASA.whatsapp.buildMessage(order);
    renderReceipt(order);
    goStep(2);
  });

  function renderReceipt(o) {
    var t = o.totals, c = o.customer, esc = u.escapeHTML;
    var payIcon = { pix: "pix", dinheiro: "cash", cartao: "card" }[o.payment.method];
    $("#receipt").innerHTML =
      '<div class="receipt__head"><div><span class="kicker">Resumo do pedido</span><h2>Confira antes de enviar</h2></div>' +
      '<div class="receipt__code"><small>Pedido</small><b>#' + esc(o.code) + "</b><small>" + esc(o.date) + "</small></div></div>" +
      '<div class="receipt__grid">' +
        '<section class="receipt__box receipt__box--items"><h3>' + BRASA.icon("bag") + "Itens</h3><ul>" +
          t.lines.map(function (l) {
            return '<li><span class="q">' + l.qty + 'x</span><span class="n">' + esc(l.product.name) +
              "<small>" + u.money(l.unit) + " cada</small></span><b>" + u.money(l.total) + "</b></li>";
          }).join("") +
        '</ul><div class="totals">' + ui.totalsRows(t) + "</div></section>" +
        '<section class="receipt__box"><h3>' + BRASA.icon("user") + "Cliente</h3><p><b>" + esc(c.name) + "</b><br>" + esc(c.phone) + "</p></section>" +
        '<section class="receipt__box"><h3>' + BRASA.icon("pin") + "Entrega</h3><p>" + esc(BRASA.whatsapp.addressText(c)) + "<br>" + esc(c.district) +
          (c.reference ? "<br><small>Ref.: " + esc(c.reference) + "</small>" : "") + "</p></section>" +
        '<section class="receipt__box"><h3>' + BRASA.icon(payIcon) + "Pagamento</h3><p>" + esc(BRASA.whatsapp.paymentText(o)) + "</p></section>" +
        (o.notes ? '<section class="receipt__box"><h3>' + BRASA.icon("note") + "Observações</h3><p>" + esc(o.notes) + "</p></section>" : "") +
      "</div>" +
      '<details class="receipt__preview"><summary>Ver mensagem que será enviada</summary><pre>' + esc(o.message) + "</pre></details>";
  }

  /* ---------------- Passo 2 -> 3: WhatsApp ---------------- */
  $("#sendWhats").addEventListener("click", function () {
    if (!order) return goStep(1);
    var url = BRASA.whatsapp.link(order.message);
    var win = null;
    try { win = window.open(url, "_blank"); } catch (err) { win = null; }
    if (win) {
      try { win.opener = null; } catch (err) {}
    } else {
      /* Bloqueador de pop-up: abre na mesma aba depois de salvar o estado */
      setTimeout(function () { window.location.href = url; }, 400);
    }
    $("#doneCode").textContent = "#" + order.code;
    $("#doneWhatsLink").href = url;
    u.storage.set("brasa77.lastOrder", { code: order.code, date: order.date, total: order.totals.total });
    cart.clear();
    goStep(3);
  });

  $("#copyOrder").addEventListener("click", function () {
    if (!order) return;
    layers.copy(order.message).then(function (ok) {
      layers.toast(ok ? "Pedido copiado para a área de transferência." : "Não foi possível copiar.", ok ? "" : "error");
    });
  });

  $("#newOrder").addEventListener("click", function () {
    order = null;
    f.notes.value = "";
    close();
    BRASA.app.scrollToHash("#cardapio");
  });

  syncPayment();

  return { open: open, close: close };
})();
