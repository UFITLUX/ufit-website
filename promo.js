// U'Fit — bandeau "bon cadeau" (fêtes de fin d'année).
// S'auto-masque après le 25/12/2026 à 23h59. Pour le rallumer plus tard :
// changer la date ci-dessous, le texte et le lien.
// Styles et animations injectés ici : style.css n'est pas touché.
(function () {
  // Ne plus rien afficher à partir du 26 décembre 2026
  if (Date.now() >= Date.parse("2026-12-26T00:00:00")) return;
  if (document.getElementById("ufit-promo")) return;

  var en = (document.documentElement.lang || "fr").toLowerCase().indexOf("en") === 0;

  // ---- Habillage de fête : paillettes, flocons, pères Noël qui scintillent
  var css =
    "#ufit-promo{position:relative;overflow:hidden}" +
    // la paillette qui balaie le bandeau
    "#ufit-promo::after{content:'';position:absolute;top:0;left:-60%;width:60%;height:100%;" +
    "background:linear-gradient(100deg,transparent,rgba(217,188,138,.22),rgba(255,255,255,.3),rgba(217,188,138,.22),transparent);" +
    "transform:skewX(-18deg);animation:ufit-paillette 6s ease-in-out infinite;pointer-events:none}" +
    "@keyframes ufit-paillette{0%{left:-60%}55%{left:110%}100%{left:110%}}" +
    // les pères Noël des deux côtés
    "#ufit-promo .star{font-size:17px;line-height:1;animation:ufit-clignote 1.8s ease-in-out infinite;" +
    "filter:drop-shadow(0 0 5px rgba(217,188,138,.55))}" +
    "#ufit-promo .star.droite{animation-delay:.9s}" +
    "@keyframes ufit-clignote{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.88)}}" +
    // les flocons
    "#ufit-promo .flocon{position:absolute;top:-14px;color:#fff;opacity:0;pointer-events:none;" +
    "text-shadow:0 0 6px rgba(255,255,255,.7);animation:ufit-tombe linear infinite}" +
    "@keyframes ufit-tombe{0%{transform:translateY(-14px) rotate(0deg);opacity:0}" +
    "15%{opacity:.85}85%{opacity:.6}100%{transform:translateY(64px) rotate(220deg);opacity:0}}" +
    // le texte garde un léger reflet doré
    "#ufit-promo .txt{position:relative;z-index:2}" +
    "#ufit-promo .txt b{text-shadow:0 0 10px rgba(217,188,138,.45)}" +
    // accessibilité : personne ne subit les animations
    "@media(prefers-reduced-motion:reduce){#ufit-promo::after,#ufit-promo .star,#ufit-promo .flocon{animation:none}" +
    "#ufit-promo .flocon{opacity:.5}}" +
    // sur mobile, moins de flocons visibles pour ne pas charger
    "@media(max-width:640px){#ufit-promo .flocon:nth-child(n+6){display:none}}";

  var style = document.createElement("style");
  style.id = "ufit-promo-style";
  style.textContent = css;
  document.head.appendChild(style);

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

  // Flocons : positions, tailles et vitesses variées pour que ça ne fasse pas mécanique
  var flocons = "";
  var formes = ["❄", "❅", "✦", "❄", "❆", "✧", "❄", "✦", "❅", "✦"];
  for (var i = 0; i < formes.length; i++) {
    var gauche = 4 + i * 9.6 + (i % 3) * 2.5; // réparti sur la largeur
    var duree = 5 + (i % 4) * 1.7; // de 5 à 10 s
    var retard = (i % 5) * 1.3;
    var taille = i % 3 === 0 ? 11 : i % 3 === 1 ? 8 : 13;
    flocons +=
      '<span class="flocon" aria-hidden="true" style="left:' +
      gauche.toFixed(1) +
      "%;font-size:" +
      taille +
      "px;animation-duration:" +
      duree +
      "s;animation-delay:" +
      retard +
      's">' +
      formes[i] +
      "</span>";
  }

  a.innerHTML =
    flocons +
    '<span class="star" aria-hidden="true">🎅</span>' +
    '<span class="txt">' +
    (en
      ? "<b>Give a U'Fit gift voucher</b> — any class, or a voucher of the amount of your choice"
      : "<b>Offrez un bon cadeau U'Fit</b> — tous les cours, ou un bon du montant de votre choix") +
    "</span>" +
    '<span class="star droite" aria-hidden="true">🎅</span>';

  var header = document.querySelector("header");
  if (header && header.parentNode) {
    header.parentNode.insertBefore(a, header.nextSibling);
  } else {
    document.body.insertBefore(a, document.body.firstChild);
  }
})();
