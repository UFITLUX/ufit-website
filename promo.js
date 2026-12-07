// U'Fit — bandeau "bon cadeau" (fêtes de fin d'année).
// S'auto-masque après le 24/12/2026 à 23h59. Pour le rallumer plus tard :
// changer la date ci-dessous, le texte et le lien.
(function () {
  // Ne plus rien afficher à partir du 25 décembre 2026
  if (Date.now() >= Date.parse("2026-12-25T00:00:00")) return;
  if (document.getElementById("ufit-promo")) return;

  var en = (document.documentElement.lang || "fr").toLowerCase().indexOf("en") === 0;
  var a = document.createElement("a");
  a.id = "ufit-promo";
  a.className = "ufit-promo";
  a.href = en ? "/en/contact.html" : "/contact.html";
  a.setAttribute(
    "aria-label",
    en
      ? "Give a U'Fit gift voucher: any class, or a voucher of the amount of your choice"
      : "Offrez un bon cadeau U'Fit : tous les cours, ou un bon du montant de votre choix",
  );
  a.innerHTML =
    '<span class="star" aria-hidden="true">✦</span>' +
    '<span class="txt">' +
    (en
      ? "<b>Give a U'Fit gift voucher</b> — any class, or a voucher of the amount of your choice"
      : "<b>Offrez un bon cadeau U'Fit</b> — tous les cours, ou un bon du montant de votre choix") +
    "</span>" +
    '<span class="star" aria-hidden="true">✦</span>';

  var header = document.querySelector("header");
  if (header && header.parentNode) {
    header.parentNode.insertBefore(a, header.nextSibling);
  } else {
    document.body.insertBefore(a, document.body.firstChild);
  }
})();
