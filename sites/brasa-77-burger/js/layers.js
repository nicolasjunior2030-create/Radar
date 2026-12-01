/* =========================================================================
   Camadas de interface: gaveta do carrinho, modal, overlay, toasts
   (bloqueio de rolagem, ESC para fechar, foco preso dentro do diálogo)
   ========================================================================= */
window.BRASA = window.BRASA || {};

BRASA.layers = (function () {
  var u = BRASA.utils;
  var overlay = u.$("#overlay");
  var stack = [];
  var lastFocus = [];

  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select,textarea,[tabindex]:not([tabindex="-1"])';

  function visibleFocusables(el) {
    return u.$$(FOCUSABLE, el).filter(function (n) {
      return n.offsetParent !== null && !n.closest("[hidden]");
    });
  }

  function lockScroll(lock) {
    var sbw = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.setProperty("--sbw", lock ? sbw + "px" : "0px");
    document.body.classList.toggle("is-locked", lock);
  }

  function open(el) {
    if (stack.indexOf(el) > -1) return;
    lastFocus.push(document.activeElement);
    stack.push(el);
    overlay.hidden = false;
    requestAnimationFrame(function () { overlay.classList.add("is-on"); });
    el.classList.add("is-open");
    el.setAttribute("aria-hidden", "false");
    lockScroll(true);
    setTimeout(function () {
      var f = visibleFocusables(el)[0];
      if (f) f.focus({ preventScroll: true });
    }, 60);
  }

  function close(el) {
    var i = stack.indexOf(el);
    if (i === -1) return;
    stack.splice(i, 1);
    el.classList.remove("is-open");
    el.setAttribute("aria-hidden", "true");
    if (!stack.length) {
      overlay.classList.remove("is-on");
      setTimeout(function () { if (!stack.length) overlay.hidden = true; }, 300);
      lockScroll(false);
    }
    var prev = lastFocus.pop();
    if (prev && prev.focus && document.contains(prev)) prev.focus({ preventScroll: true });
  }

  function top() { return stack[stack.length - 1]; }

  overlay.addEventListener("click", function () {
    var t = top();
    if (t) t.dispatchEvent(new CustomEvent("layer:dismiss"));
  });

  document.addEventListener("keydown", function (e) {
    var t = top();
    if (!t) return;
    if (e.key === "Escape") {
      t.dispatchEvent(new CustomEvent("layer:dismiss"));
    } else if (e.key === "Tab") {
      var f = visibleFocusables(t);
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Toasts ---------- */
  var toastBox = u.$("#toasts");
  function toast(message, type, opts) {
    opts = opts || {};
    var el = document.createElement("div");
    el.className = "toast" + (type ? " toast--" + type : "");
    el.innerHTML = BRASA.icon(type === "error" ? "close" : type === "info" ? "sparkle" : "check") +
      "<span>" + u.escapeHTML(message) + "</span>" +
      (opts.action ? '<button type="button" class="toast__action">' + u.escapeHTML(opts.action.label) + "</button>" : "");
    if (opts.action) {
      el.querySelector(".toast__action").addEventListener("click", function () {
        opts.action.onClick();
        dismiss();
      });
    }
    toastBox.appendChild(el);
    while (toastBox.children.length > 3) toastBox.removeChild(toastBox.firstChild);
    requestAnimationFrame(function () { el.classList.add("is-in"); });
    var timer = setTimeout(dismiss, opts.duration || 2800);
    function dismiss() {
      clearTimeout(timer);
      el.classList.remove("is-in");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
    }
  }

  /* Copiar texto (com alternativa para navegadores sem Clipboard API) */
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
    }
    return Promise.resolve(fallback());
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      return ok;
    }
  }

  return { open: open, close: close, top: top, toast: toast, copy: copy };
})();
