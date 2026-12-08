// U'Fit — bandeaux d'opérations du site (rentrée, Halloween, fêtes de fin d'année).
//
// COMMENT ÇA MARCHE
// Les opérations sont listées dans OPERATIONS ci-dessous, chacune avec sa
// période. Celle qui correspond à la date du jour s'affiche, les autres
// dorment. Elles ne s'écrasent plus l'une l'autre : avant le 08/12/2026 ce
// fichier ne contenait qu'un seul bandeau, et celui de Noël avait effacé
// celui de la rentrée.
//
// CE QU'IL Y A À FAIRE CHAQUE ANNÉE
// - Noël : rien. Période fixe, même texte, il se rallume tout seul.
// - Rentrée : la date de reprise change (quel mercredi), et l'offre aussi
//   (le 1er cours est-il encore gratuit ?). Mettre à jour "au" et les deux
//   textes, puis passer "actif" à true.
// - Halloween : visuel et texte pas encore décidés, "actif" reste à false.
//
// Processus validé avec Julien le 08/12/2026 : un mail part à Meghan un mois
// avant, elle valide ou modifie, elle le dit à Julien, Julien valide, et la
// mise en ligne se fait le jour J.
//
// Styles et animations injectés ici : style.css n'est pas touché.
(function () {
  // Périodes en "MM-JJ", bornes incluses. Une période qui passe le Nouvel An
  // (ex. "12-26" → "01-06") fonctionne aussi.
  var OPERATIONS = [
    {
      nom: "rentree",
      actif: false, // ← true quand Meghan a validé la date et l'offre
      du: "08-20",
      au: "09-16", // ← LA DATE DE REPRISE, à changer chaque année
      href: function (en) {
        return "https://app.ufit.lu";
      },
      aria: {
        fr: "Reprise des cours le mercredi 16 septembre — réservez votre cours gratuit",
        en: "Classes resume Wednesday 16 September — book your free class",
      },
      texte: {
        fr: "<b>Reprise des cours le mercredi 16 septembre</b> — 1<sup>er</sup> cours gratuit",
        en: "<b>Classes resume Wednesday 16 September</b> — first class free",
      },
      habillage: null, // bandeau sobre, deux étoiles dorées
    },
    {
      nom: "halloween",
      actif: false, // ← à créer, voir [[U'Fit]] dans le coffre
      du: "10-01",
      au: "10-31",
      href: function (en) {
        return en ? "/en/" : "/";
      },
      aria: { fr: "", en: "" },
      texte: { fr: "", en: "" },
      habillage: null,
    },
    {
      nom: "noel",
      actif: true,
      du: "11-01",
      au: "12-25", // visible le 25, plus rien le 26
      href: function (en) {
        return en ? "/en/cadeau.html" : "/cadeau.html";
      },
      aria: {
        fr: "Offrez un bon cadeau U'Fit : tous les cours, ou un bon du montant de votre choix",
        en: "Give a U'Fit gift voucher: any class, or a voucher of the amount of your choice",
      },
      texte: {
        fr: "<b>Offrez un bon cadeau U'Fit</b> — tous les cours, ou un bon du montant de votre choix",
        en: "<b>Give a U'Fit gift voucher</b> — any class, or a voucher of the amount of your choice",
      },
      habillage: "fetes", // flocons, paillette dorée, pères Noël
    },
  ];

  // ---- Quelle opération aujourd'hui ?
  var d = new Date();
  var jour =
    ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);

  function dansLaPeriode(op) {
    if (op.du <= op.au) return jour >= op.du && jour <= op.au;
    return jour >= op.du || jour <= op.au; // période qui passe le Nouvel An
  }

  var op = null;
  for (var k = 0; k < OPERATIONS.length; k++) {
    var o = OPERATIONS[k];
    if (o.actif && o.texte.fr && dansLaPeriode(o)) {
      op = o;
      break;
    }
  }
  if (!op) return;
  if (document.getElementById("ufit-promo")) return;

  var en =
    (document.documentElement.lang || "fr").toLowerCase().indexOf("en") === 0;
  var langue = en ? "en" : "fr";

  // ---- Habillage de fête : paillettes, flocons, pères Noël qui scintillent
  if (op.habillage === "fetes") {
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
  }

  var a = document.createElement("a");
  a.id = "ufit-promo";
  a.className = "ufit-promo";
  a.href = op.href(en);
  a.setAttribute("aria-label", op.aria[langue]);

  // Flocons : positions, tailles et vitesses variées pour que ça ne fasse pas mécanique
  var flocons = "";
  if (op.habillage === "fetes") {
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
  }

  var etoile = op.habillage === "fetes" ? "🎅" : "✦";

  a.innerHTML =
    flocons +
    '<span class="star" aria-hidden="true">' +
    etoile +
    "</span>" +
    '<span class="txt">' +
    op.texte[langue] +
    "</span>" +
    '<span class="star droite" aria-hidden="true">' +
    etoile +
    "</span>";

  var header = document.querySelector("header");
  if (header && header.parentNode) {
    header.parentNode.insertBefore(a, header.nextSibling);
  } else {
    document.body.insertBefore(a, document.body.firstChild);
  }
})();
