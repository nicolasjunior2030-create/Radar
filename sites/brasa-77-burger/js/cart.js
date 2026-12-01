/* =========================================================================
   Carrinho — estado, regras de preço e persistência (localStorage)
   ========================================================================= */
window.BRASA = window.BRASA || {};

BRASA.cart = (function () {
  var KEY = "brasa77.cart.v1";
  var u = BRASA.utils;
  var cfg = BRASA.config;
  var listeners = [];
  var MAX_QTY = 30;

  var byId = {};
  BRASA.products.forEach(function (p) { byId[p.id] = p; });

  /* Carrega e higieniza o estado salvo (remove produtos que saíram do cardápio). */
  var saved = u.storage.get(KEY, null) || {};
  var state = {
    items: Array.isArray(saved.items)
      ? saved.items.filter(function (it) { return it && byId[it.id] && it.qty > 0; })
          .map(function (it) { return { id: it.id, qty: Math.min(MAX_QTY, Math.floor(it.qty)) }; })
      : [],
    coupon: saved.coupon && cfg.coupons[saved.coupon] ? saved.coupon : null
  };

  function persist() { u.storage.set(KEY, state); }

  function emit(detail) {
    persist();
    listeners.forEach(function (fn) { fn(api.summary(), detail || {}); });
  }

  function find(id) {
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i];
    return null;
  }

  var api = {
    product: function (id) { return byId[id]; },

    add: function (id, qty) {
      if (!byId[id]) return;
      var it = find(id);
      if (it) it.qty = Math.min(MAX_QTY, it.qty + (qty || 1));
      else state.items.push({ id: id, qty: Math.min(MAX_QTY, qty || 1) });
      emit({ type: "add", id: id });
    },

    setQty: function (id, qty) {
      var it = find(id);
      if (!it) return;
      if (qty <= 0) return api.remove(id);
      it.qty = Math.min(MAX_QTY, qty);
      emit({ type: "qty", id: id });
    },

    increment: function (id) {
      var it = find(id);
      if (it) api.setQty(id, it.qty + 1);
    },

    decrement: function (id) {
      var it = find(id);
      if (it) api.setQty(id, it.qty - 1);
    },

    remove: function (id) {
      state.items = state.items.filter(function (i) { return i.id !== id; });
      emit({ type: "remove", id: id });
    },

    clear: function () {
      state.items = [];
      state.coupon = null;
      emit({ type: "clear" });
    },

    qtyOf: function (id) {
      var it = find(id);
      return it ? it.qty : 0;
    },

    /* Retorna { ok, message } */
    applyCoupon: function (code) {
      var c = String(code || "").trim().toUpperCase();
      if (!c) return { ok: false, message: "Digite um cupom." };
      var rule = cfg.coupons[c];
      if (!rule) return { ok: false, message: "Cupom inválido ou expirado." };
      var sub = api.summary().subtotal;
      if (rule.min && sub < rule.min) {
        return { ok: false, message: "Este cupom vale para pedidos a partir de " + u.money(rule.min) + "." };
      }
      state.coupon = c;
      emit({ type: "coupon" });
      return { ok: true, message: "Cupom " + c + " aplicado: " + rule.label + "." };
    },

    removeCoupon: function () {
      state.coupon = null;
      emit({ type: "coupon" });
    },

    summary: function () {
      var lines = state.items.map(function (it) {
        var p = byId[it.id];
        return { id: it.id, product: p, qty: it.qty, unit: p.price, total: u.round2(p.price * it.qty) };
      });
      var count = lines.reduce(function (s, l) { return s + l.qty; }, 0);
      var subtotal = u.round2(lines.reduce(function (s, l) { return s + l.total; }, 0));
      var savings = u.round2(lines.reduce(function (s, l) {
        return s + (l.product.oldPrice ? (l.product.oldPrice - l.product.price) * l.qty : 0);
      }, 0));

      /* Cupom: revalida o mínimo a cada mudança no carrinho */
      var discount = 0, coupon = null, couponInvalid = false;
      if (state.coupon) {
        var rule = cfg.coupons[state.coupon];
        if (rule && subtotal >= (rule.min || 0)) {
          coupon = state.coupon;
          discount = rule.type === "percent" ? subtotal * rule.value / 100 : rule.value;
          discount = u.round2(Math.min(discount, subtotal));
        } else if (rule) {
          couponInvalid = true;
        }
      }

      var afterDiscount = u.round2(subtotal - discount);
      var freeDelivery = count > 0 && afterDiscount >= cfg.freeDeliveryFrom;
      var delivery = count === 0 || freeDelivery ? 0 : cfg.deliveryFee;
      var total = u.round2(afterDiscount + delivery);
      var missingForFree = freeDelivery || count === 0 ? 0 : u.round2(cfg.freeDeliveryFrom - afterDiscount);
      var belowMinimum = count > 0 && subtotal < (cfg.minimumOrder || 0);

      return {
        lines: lines,
        count: count,
        subtotal: subtotal,
        savings: savings,
        coupon: coupon,
        pendingCoupon: couponInvalid ? state.coupon : null,
        discount: discount,
        delivery: delivery,
        freeDelivery: freeDelivery,
        missingForFree: missingForFree,
        belowMinimum: belowMinimum,
        total: total
      };
    },

    subscribe: function (fn) {
      listeners.push(fn);
      fn(api.summary(), { type: "init" });
    }
  };

  /* Sincroniza entre abas abertas */
  window.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    var next = u.storage.get(KEY, null) || {};
    state.items = Array.isArray(next.items) ? next.items.filter(function (it) { return byId[it.id]; }) : [];
    state.coupon = next.coupon || null;
    listeners.forEach(function (fn) { fn(api.summary(), { type: "sync" }); });
  });

  return api;
})();
