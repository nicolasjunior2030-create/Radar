/* =========================================================================
   Ícones SVG (traço) — uso: BRASA.icon("cart")
   ========================================================================= */
window.BRASA = window.BRASA || {};

(function () {
  var P = {
    cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
    flame: '<path d="M12 3c1 3.5 5 5.6 5 10.2A5 5 0 0 1 7 13.2c0-2.2 1-3.8 2.3-4.8 0 2 .8 3.1 2.1 3.5C10.6 8.6 11.2 5.6 12 3z"/>',
    burger: '<path d="M4 11a8 6 0 0 1 16 0zM3.5 14.5h17M5 18h14a1 1 0 0 0 1-1v-.5H4v.5a1 1 0 0 0 1 1z"/><path d="M4 14.5c1.2-1.5 2.6-1.5 4 0s2.8 1.5 4 0 2.8-1.5 4 0 2.8 1.5 4 0"/>',
    fries: '<path d="M6 10h12l-1.6 10H7.6z"/><path d="M8 10V4.5M10.7 10V3.5M13.3 10V3.5M16 10V4.5"/>',
    drink: '<path d="M7 7h10l-1.4 13H8.4z"/><path d="M6 7h12M13 7l2-4h3"/>',
    dessert: '<path d="M6 11a6 6 0 0 1 12 0z"/><path d="M5 11h14l-2 9H7z"/><path d="M12 5V3"/>',
    combo: '<path d="M3 13a6 4.5 0 0 1 12 0zM2.5 15.5h13M4 18.5h10"/><path d="M17 9h4l-1 11h-2z"/>',
    meat: '<path d="M15.5 4.5c3 1 4.6 4.3 3.4 7.3-1.6 4-7 7.7-11 7.7-2.6 0-4.4-1.6-4.4-4 0-4.2 5-8.5 7.8-10.4 1.3-.8 2.8-1.1 4.2-.6z"/><circle cx="14" cy="10" r="2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-4 6-6.5 9-8"/>',
    bike: '<circle cx="6" cy="16.5" r="3.5"/><circle cx="18" cy="16.5" r="3.5"/><path d="M6 16.5l4-7h5l3 7M10 9.5L8.5 6H6M15 9.5l1-3h2.5"/>',
    hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-2.6 0-4-1.2-5.4-3.4L3.8 13a1.5 1.5 0 0 1 2.5-1.6L8 13.5"/>',
    crown: '<path d="M3.5 8l4 3.5L12 5l4.5 6.5 4-3.5-1.8 10H5.3z"/><path d="M5.3 20h13.4"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    phone: '<path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5V19a1.5 1.5 0 0 1-1.6 1.5C10.3 20 4 13.7 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>',
    facebook: '<path d="M14 21v-7.5h2.6l.4-3H14V8.7c0-.9.3-1.6 1.6-1.6H17V4.4a20 20 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.1H8v3h2.6V21"/>',
    tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6"/>',
    whatsapp: '<path d="M4.5 19.5l1.1-3.9A8 8 0 1 1 8.6 18.6z"/><path d="M9.3 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.5.9 1.4 1.8 2.4 2.3.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.3.2.3.4 0 .9-.7 1.7-1.6 1.8-1 .1-2.5-.3-4.2-1.8-1.7-1.6-2.4-3-2.4-4 0-.6.1-1.2.3-1.8z" fill="currentColor" stroke="none"/>',
    pix: '<path d="M12 3.2l3.6 3.6-3.6 3.6-3.6-3.6zM12 13.6l3.6 3.6-3.6 3.6-3.6-3.6zM3.2 12l3.6-3.6 3.6 3.6-3.6 3.6zM13.6 12l3.6-3.6 3.6 3.6-3.6 3.6z"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9.5h19M6 15h4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    tag: '<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z"/><circle cx="8" cy="8" r="1.4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c1.2-4 4.3-6 8-6s6.8 2 8 6"/>',
    bag: '<path d="M5 8h14l-1 12.5H6z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
    note: '<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4M8.5 12.5h7M8.5 16h5"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'
  };

  BRASA.icon = function (name, extraClass) {
    var body = P[name] || P.flame;
    return '<svg class="ic' + (extraClass ? " " + extraClass : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + "</svg>";
  };
})();
