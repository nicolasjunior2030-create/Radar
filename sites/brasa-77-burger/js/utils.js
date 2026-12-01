/* =========================================================================
   Utilitários compartilhados
   ========================================================================= */
window.BRASA = window.BRASA || {};

BRASA.utils = (function () {
  var brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

  function money(value) {
    return brl.format(Math.round((Number(value) || 0) * 100) / 100).replace(/ /g, " ");
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function escapeHTML(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* localStorage protegido (modo privado, bloqueio de cookies etc.) */
  var storage = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch (e) { /* armazenamento indisponível: segue em memória */ }
    },
    remove: function (key) {
      try { window.localStorage.removeItem(key); } catch (e) {}
    }
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function onlyDigits(s) { return String(s || "").replace(/\D+/g, ""); }

  /* Máscara de telefone brasileiro: (11) 98765-4321 / (11) 3456-7890 */
  function maskPhone(value) {
    var d = onlyDigits(value).slice(0, 11);
    if (d.length <= 2) return d.length ? "(" + d : "";
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }

  /* Converte "100", "100,50", "R$ 1.200,00" em número */
  function parseMoney(value) {
    var s = String(value || "").replace(/[^\d,.-]/g, "");
    if (!s) return NaN;
    if (s.indexOf(",") > -1) s = s.replace(/\./g, "").replace(",", ".");
    return parseFloat(s);
  }

  function maskMoney(value) {
    var d = onlyDigits(value).slice(0, 7);
    if (!d) return "";
    var n = parseInt(d, 10) / 100;
    return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function toMinutes(hhmm) {
    var p = hhmm.split(":");
    return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
  }

  /* Status de funcionamento com base em BRASA.config.hours (aceita virada da meia-noite). */
  function storeStatus(date) {
    var hours = BRASA.config.hours;
    var now = date || new Date();
    var day = now.getDay();
    var mins = now.getHours() * 60 + now.getMinutes();

    var today = hours[day];
    if (today) {
      var o = toMinutes(today[0]), c = toMinutes(today[1]);
      if (c <= o) c += 24 * 60;
      if (mins >= o && mins < c) return { open: true, closesAt: today[1] };
    }
    var yesterday = hours[(day + 6) % 7];
    if (yesterday) {
      var yo = toMinutes(yesterday[0]), yc = toMinutes(yesterday[1]);
      if (yc <= yo && mins < yc) return { open: true, closesAt: yesterday[1] };
    }
    /* Próxima abertura */
    for (var i = 0; i < 7; i++) {
      var d = (day + i) % 7;
      var h = hours[d];
      if (!h) continue;
      if (i === 0 && toMinutes(h[0]) <= mins) continue;
      var names = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
      return { open: false, opensAt: h[0], opensDay: i === 0 ? "hoje" : i === 1 ? "amanhã" : names[d] };
    }
    return { open: false };
  }

  function orderCode() {
    var n = Date.now().toString(36).toUpperCase().slice(-4);
    var r = Math.floor(Math.random() * 90 + 10);
    return "B77-" + n + r;
  }

  return {
    money: money,
    round2: round2,
    escapeHTML: escapeHTML,
    storage: storage,
    $: $,
    $$: $$,
    onlyDigits: onlyDigits,
    maskPhone: maskPhone,
    maskMoney: maskMoney,
    parseMoney: parseMoney,
    prefersReducedMotion: prefersReducedMotion,
    storeStatus: storeStatus,
    orderCode: orderCode
  };
})();
