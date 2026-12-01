/* =========================================================================
   Montagem da mensagem do pedido e link do WhatsApp
   ========================================================================= */
window.BRASA = window.BRASA || {};

BRASA.whatsapp = (function () {
  var u = BRASA.utils;
  var cfg = BRASA.config;

  var PAY_LABEL = { pix: "Pix", dinheiro: "Dinheiro", cartao: "Cartão" };

  function paymentText(order) {
    var p = order.payment;
    if (p.method === "dinheiro") {
      if (p.changeFor) {
        return "Dinheiro — troco para " + u.money(p.changeFor) + " (levar " + u.money(p.changeFor - order.totals.total) + " de troco)";
      }
      return "Dinheiro — sem troco (valor exato)";
    }
    if (p.method === "cartao") return "Cartão (" + p.cardType + ") — maquininha na entrega";
    if (p.method === "pix") return "Pix — chave " + cfg.pixKey + " (comprovante enviado nesta conversa)";
    return PAY_LABEL[p.method] || p.method;
  }

  function addressText(c) {
    var line = c.street + ", " + c.number + (c.complement ? " — " + c.complement : "");
    return line;
  }

  /* Mensagem com *negrito* do WhatsApp, organizada por blocos */
  function buildMessage(order) {
    var t = order.totals;
    var c = order.customer;
    var L = [];
    L.push("🔥 *NOVO PEDIDO — " + cfg.storeName + "*");
    L.push("Pedido: *#" + order.code + "*");
    L.push("Data: " + order.date);
    L.push("");
    L.push("🍔 *ITENS DO PEDIDO*");
    t.lines.forEach(function (l) {
      L.push("• " + l.qty + "x " + l.product.name + " — " + u.money(l.unit) + " un. = *" + u.money(l.total) + "*");
    });
    L.push("");
    L.push("🧾 *VALORES*");
    L.push("Subtotal: " + u.money(t.subtotal));
    if (t.coupon) L.push("Desconto (cupom " + t.coupon + "): -" + u.money(t.discount));
    L.push("Entrega: " + (t.delivery === 0 ? "Grátis" : u.money(t.delivery)));
    L.push("*TOTAL: " + u.money(t.total) + "*");
    L.push("");
    L.push("👤 *CLIENTE*");
    L.push("Nome: " + c.name);
    L.push("Telefone: " + c.phone);
    L.push("");
    L.push("📍 *ENDEREÇO DE ENTREGA*");
    L.push(addressText(c));
    L.push("Bairro: " + c.district);
    if (c.reference) L.push("Referência: " + c.reference);
    L.push("");
    L.push("💳 *PAGAMENTO*");
    L.push(paymentText(order));
    if (order.notes) {
      L.push("");
      L.push("📝 *OBSERVAÇÕES*");
      L.push(order.notes);
    }
    L.push("");
    L.push("Aguardo a confirmação. Obrigado!");
    return L.join("\n");
  }

  function link(text) {
    return "https://wa.me/" + u.onlyDigits(cfg.whatsappNumber) + (text ? "?text=" + encodeURIComponent(text) : "");
  }

  return {
    buildMessage: buildMessage,
    link: link,
    paymentText: paymentText,
    addressText: addressText
  };
})();
