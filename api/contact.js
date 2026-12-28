// Reçoit les soumissions des formulaires du site et envoie l'email via Resend
// depuis notifications@ufit.lu (domaine authentifié) vers ufitlux@gmail.com.
// Remplace Web3Forms (meilleure délivrabilité, plus de spam).

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const TO = "ufitlux@gmail.com";
const FROM = "U'Fit <notifications@ufit.lu>";
const REPLY_FALLBACK = "ufitlux@gmail.com";

// Coordonnées bancaires, identiques à celles de l'appli (lib/bank.ts).
const BANK = {
  holder: "TEAM U'FIT",
  iban: "LU26 0019 7555 6216 4000",
  bic: "BCEELULL",
};

// Enregistre la vente dans Supabase, pour les statistiques de l'admin.
// Best effort : si la base refuse, la demande part quand même par mail.
async function saveGiftVoucher(d) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return;
  try {
    await fetch(url + "/rest/v1/gift_vouchers", {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        buyer_name: d.acheteur || "—",
        buyer_email: d.acheteurEmail,
        beneficiary_name: d.beneficiaire || "—",
        beneficiary_email: d.beneficiaireEmail || null,
        delivery: d.envoiDirect ? "beneficiary" : "buyer",
        gift_type: d.type || "—",
        amount_cents: d.montantCents,
        message: d.message || null,
        reference: d.reference,
        lang: d.lang,
      }),
    });
  } catch (e) {
    // Les statistiques ne doivent jamais bloquer une vente.
  }
}

// Montant en centimes : soit le prix affiché dans le libellé choisi
// (« … (250 €) »), soit la somme saisie pour un bon libre.
function montantEnCents(type, saisi) {
  const dansLeType = /\((\d+(?:[.,]\d+)?)\s*€\)/.exec(type || "");
  const brut = dansLeType ? dansLeType[1] : (saisi || "").replace(/[^\d.,]/g, "");
  if (!brut) return null;
  const n = parseFloat(String(brut).replace(",", "."));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

// Mail envoyé à l'acheteur d'un bon cadeau, repris du mail de virement de
// l'appli : même structure, même ton, mêmes coordonnées.
function giftEmail(d) {
  const p = (t) =>
    `<p style="font-size:15px;line-height:1.65;margin:0 0 16px">${t}</p>`;
  const row = (k, v) =>
    `<tr><td style="padding:5px 16px 5px 0;color:#8a857b">${k}</td><td style="padding:5px 0"><strong>${v}</strong></td></tr>`;

  const recap =
    `<table style="font-size:15px;line-height:1.5;margin:0 0 20px">` +
    row("Offert à", esc(d.beneficiaire || "—")) +
    row("Le cadeau", esc(d.type || "—")) +
    (d.montant ? row("Montant", esc(d.montant)) : "") +
    `</table>`;

  const bankBox =
    `<div style="background:#faf8f3;border-left:3px solid #C8A96E;padding:16px 18px;margin:0 0 20px">` +
    `<table style="font-size:15px;line-height:1.6">` +
    row("Titulaire", BANK.holder) +
    row("IBAN", BANK.iban) +
    row("BIC", BANK.bic) +
    row("Communication", esc(d.reference)) +
    `</table></div>`;

  const body =
    p(`Bonjour ${esc(d.acheteur) || ""},`) +
    p("Merci ! Votre demande de bon cadeau est bien enregistr&eacute;e. Voici le r&eacute;capitulatif :") +
    recap +
    p(
      "Pour la finaliser, merci d'effectuer un <strong>virement bancaire</strong> avec les coordonn&eacute;es ci-dessous. <strong>Nous vous envoyons le bon d&egrave;s que nous avons re&ccedil;u le paiement.</strong>",
    ) +
    bankBox +
    p(
      "Merci de recopier la communication telle quelle : c'est ce qui nous permet de rattacher votre virement &agrave; votre bon.",
    ) +
    p("<strong>Inutile de refaire la demande :</strong> elle est bien enregistr&eacute;e de notre c&ocirc;t&eacute;, il ne manque que le virement.") +
    p("Une question ? R&eacute;pondez simplement &agrave; ce mail.") +
    p("&Agrave; tr&egrave;s vite,<br><em>Meghan &amp; l'&eacute;quipe U'Fit</em>");

  return `<div style="margin:0;background:#f4f1ea;padding:24px 12px;font-family:Helvetica,Arial,sans-serif;color:#2b2b2b">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-top:4px solid #C8A96E;border-radius:4px;overflow:hidden">
    <div style="padding:30px 34px">
      <div style="font-size:26px;font-weight:bold;letter-spacing:.02em;color:#111">U<span style="color:#C8A96E">&#39;</span>Fit</div>
      <div style="width:46px;height:2px;background:#C8A96E;margin:14px 0 22px"></div>
      ${body}
    </div>
    <div style="background:#faf8f3;padding:16px 34px;font-size:12px;color:#8a857b;border-top:1px solid #eee">
      Une question, un souci ? &Eacute;crivez-nous sur <a href="https://wa.me/33642873181" style="color:#8a857b">WhatsApp</a> ou &agrave; <a href="mailto:ufitlux@gmail.com" style="color:#8a857b">ufitlux@gmail.com</a>.
      <div style="margin-top:10px">U&#39;Fit Luxembourg &middot; Salle Fit &amp; Fresh, 15 Av. de la Fa&iuml;encerie, Limpertsberg</div>
    </div>
  </div>
</div>`;
}

// Accusé de réception du questionnaire mariage (mariés ou témoins). Sans IBAN ni
// tarif : la formule cochée n'est pas définitive, Meghan appelle d'abord. On n'y
// recopie rien de ce que la personne a saisi, pour qu'un robot ne puisse pas faire
// partir son texte à quelqu'un d'autre avec notre adresse.
function weddingEmail({ en, temoins }) {
  const p = (t) =>
    `<p style="font-size:15px;line-height:1.65;margin:0 0 16px">${t}</p>`;
  const danse = en
    ? temoins ? "the witnesses' choreography" : "your first dance"
    : temoins ? "la chor&eacute;graphie des t&eacute;moins" : "votre ouverture de bal";
  const body = en
    ? p("Hello,") +
      p(`Thank you! We have received your questionnaire for ${danse}.`) +
      p("Meghan will read your answers, then call you to talk about your project. You will choose the package that suits you together. <strong>Nothing is final yet, and no payment is due at this stage.</strong>") +
      p("Would you like to add some music, a video or a detail before then? Simply reply to this email.") +
      p("See you soon,<br><em>Meghan &amp; the U'Fit team</em>")
    : p("Bonjour,") +
      p(`Merci ! Nous avons bien re&ccedil;u votre questionnaire pour ${danse}.`) +
      p("Meghan va lire vos r&eacute;ponses, puis vous appeler pour parler de votre projet. Vous choisirez ensemble la formule qui vous convient. <strong>Rien n'est d&eacute;finitif, et vous n'avez rien &agrave; r&eacute;gler pour le moment.</strong>") +
      p("Une musique, une vid&eacute;o ou une pr&eacute;cision &agrave; ajouter d'ici l&agrave; ? R&eacute;pondez simplement &agrave; ce mail.") +
      p("&Agrave; tr&egrave;s vite,<br><em>Meghan &amp; l'&eacute;quipe U'Fit</em>");
  const pied = en
    ? ["Any questions? Message us on", "or at"]
    : ["Une question, un souci ? &Eacute;crivez-nous sur", "ou &agrave;"];

  return `<div style="margin:0;background:#f4f1ea;padding:24px 12px;font-family:Helvetica,Arial,sans-serif;color:#2b2b2b">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-top:4px solid #C8A96E;border-radius:4px;overflow:hidden">
    <div style="padding:30px 34px">
      <div style="font-size:26px;font-weight:bold;letter-spacing:.02em;color:#111">U<span style="color:#C8A96E">&#39;</span>Fit</div>
      <div style="width:46px;height:2px;background:#C8A96E;margin:14px 0 22px"></div>
      ${body}
    </div>
    <div style="background:#faf8f3;padding:16px 34px;font-size:12px;color:#6b665d;border-top:1px solid #eee">
      ${pied[0]} <a href="https://wa.me/33642873181" style="color:#6b665d">WhatsApp</a> ${pied[1]} <a href="mailto:ufitlux@gmail.com" style="color:#6b665d">ufitlux@gmail.com</a>.
      <div style="margin-top:10px">U&#39;Fit Luxembourg</div>
    </div>
  </div>
</div>`;
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function respond(req, res, next, ok) {
  const wantsJson = (req.headers.accept || "").includes("application/json");
  if (wantsJson) {
    res.status(200).json({ success: ok });
    return;
  }
  res.statusCode = 303;
  res.setHeader("Location", next || "/merci.html");
  res.end();
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).send("Method Not Allowed");
    return;
  }

  const b = req.body && typeof req.body === "object" ? req.body : {};
  const next = (b._next && String(b._next)) || "/merci.html";

  // Anti-spam 1 : champ piège rempli => on fait comme si tout allait bien
  if (b.botcheck) {
    const entreprise = /^Demande entreprise/.test(String(b.subject || ""));
    respond(req, res, entreprise ? "/merci.html" : next, true);
    return;
  }

  // Anti-spam 2 : contenu suspect (spam russe = cyrillique, pubs casino/crypto,
  // ou plusieurs liens). Un client/partenaire légitime (collab, entreprise) peut
  // très bien envoyer UN lien vers son site — on ne bloque pas sur ça seul.
  const allText = Object.keys(b)
    .map((k) => (Array.isArray(b[k]) ? b[k].join(" ") : String(b[k] ?? "")))
    .join(" \n ");
  const nom = String(b.Nom || b.nom || "").trim().toLowerCase();
  const prenom = String(b.Prénom || b.Prenom || b.prénom || b.prenom || "")
    .trim()
    .toLowerCase();
  // Un contenu douteux n'est pas jeté : il part avec un objet marqué « [À vérifier] ».
  // Une société donne volontiers son site, ou organise une « soirée casino » : mieux
  // vaut un spam de plus qu'un client perdu en silence (tous les formulaires depuis
  // le 28/12/2026). Seules les signatures de robot restent bloquées sans bruit.
  const estEntreprise = /^Demande entreprise/.test(String(b.subject || ""));
  // Page de remerciement des envois bloqués : pas celle qu'on mesure.
  const nextBloque = estEntreprise
    ? next.startsWith("/en/") ? "/en/merci.html" : "/merci.html"
    : next;
  // Le questionnaire mariage demande des liens (musique, vidéos repérées) : ceux des
  // plateformes habituelles n'y comptent pas comme du spam.
  const estMariage = /^Mariage/.test(String(b.subject || ""));
  const liensAttendus =
    /https?:\/\/(?:[a-z0-9-]+\.)*(?:youtube\.com|youtu\.be|spotify\.com|deezer\.com|music\.apple\.com|instagram\.com|tiktok\.com|facebook\.com|pinterest\.(?:com|fr)|pin\.it|vimeo\.com)(?=[\/?#\s]|$)/gi;
  const textePourLiens = estMariage ? allText.replace(liensAttendus, "") : allText;
  const nbLiens = (textePourLiens.match(/https?:\/\//gi) || []).length;

  // Signature de robot : code de forum ou balise HTML dans le texte. Personne n'écrit
  // ça à la main. (« href= » seul peut figurer dans l'adresse d'une vraie vidéo.)
  const signatureRobot = /\[url|\[\/url\]|<a\s[^>]*href\s*=/i.test(allText);
  if (signatureRobot && !estEntreprise) {
    // On répond "ok" pour ne pas signaler au bot qu'il est filtré, mais on n'envoie rien.
    respond(req, res, next, true);
    return;
  }

  const douteuxContenu =
    /[Ѐ-ӿ]/.test(allText) || // cyrillique
    /\bBTC\b|\bcrypto\b|\bcasino\b|\bbetting\b|\bgambl(?:e|ing)\b|\bpoker\b|\bslot\s*machine|\bjackpot\b|\bsportsbook\b|\bwager/i.test(
      allText,
    ) || // pubs casino/crypto (peu importe le nombre de liens)
    nbLiens >= 2 || // plusieurs liens
    (estEntreprise && /\bhref\s*=/i.test(allText)) ||
    (nom && nom === prenom && /https?:\/\//i.test(allText)); // nom = prénom + lien
  let douteux = Boolean(signatureRobot || douteuxContenu);

  // Anti-spam 3 : spam de "link building" / SEO (cas Johnsonedife, sept. 2026).
  // Ces messages n'ont qu'UN seul lien, donc la règle des 2+ liens ne les voit pas.
  // 1) lien vers un TLD jetable quasi exclusivement utilisé par les spammeurs
  // 2) vocabulaire d'outils de spam SEO (Xrumer, GSA SER, backlinks...)
  // 3) Nom contenu dans le Prénom (ou l'inverse) + un lien : bot qui remplit les
  //    deux champs avec la même chaîne (« Johnsonedife » / « JohnsonedifeYO »).
  const liensTldRisque =
    /https?:\/\/[^\s\/"'<>]*\.(?:monster|xyz|top|icu|buzz|sbs|cyou|bond|click|rest|loan|work|quest|cfd|lol|uno)(?:[\/:?#]|\s|$)/i;
  const spamSeo =
    /\bxrumer\b|\bgsa\s*ser\b|\bscrapebox\b|\bsenuke\b|\bbacklinks?\b|\blink[-\s]?building\b|\bdo-?follow\b|\bserps?\b|\bdomain\s+authority\b|\bseo\s+(?:links?|servi|expert|agenc|pack)|\bguest\s+post|\bmass\s+(?:posting|mailing)\b/i;
  // « quasi identiques » = l'un est le préfixe de l'autre à 3 caractères près, sur
  // une base d'au moins 6 lettres. Ça vise « Johnsonedife »/« JohnsonedifeYO » sans
  // toucher aux vrais noms composés (Jean / Jean-Pierre, Marie / Marie-Claire).
  const norm = (s) => s.replace(/[^a-z0-9à-ÿ]/g, "");
  const nA = norm(nom);
  const nB = norm(prenom);
  const court = nA.length <= nB.length ? nA : nB;
  const long = nA.length <= nB.length ? nB : nA;
  const nomsQuasiIdentiques =
    court.length >= 6 && long.startsWith(court) && long.length - court.length <= 3;
  // De vrais gens s'appellent Martine Martin : ce signal-là ne bloque plus, il marque.
  if (nomsQuasiIdentiques && /https?:\/\//i.test(allText)) douteux = true;
  if (liensTldRisque.test(allText) || spamSeo.test(allText)) {
    // Idem : on répond "ok" au bot, mais aucun mail n'est envoyé.
    if (!estEntreprise) {
      respond(req, res, next, true);
      return;
    }
    douteux = true;
  }

  // Anti-spam 4 : piège temporel. app.js note dans le champ caché « _t » le temps
  // (en ms) écoulé entre l'ouverture de la page et l'envoi. Personne ne remplit un
  // de ces formulaires en moins de 5 secondes — ils demandent tous un message tapé.
  const tRemplissage = Number(b._t);
  const tConnu =
    b._t !== undefined && b._t !== "" && Number.isFinite(tRemplissage);
  const contientLien = /https?:\/\//i.test(allText);
  if (
    (tConnu && tRemplissage < 5000) ||
    // « _t » absent = l'envoi n'est jamais passé par une page du site (bot qui
    // poste directement sur /api/contact). On ne bloque alors que s'il pousse un
    // lien : un visiteur sans JavaScript qui pose une simple question passe.
    (!tConnu && contientLien)
  ) {
    respond(req, res, nextBloque, true);
    return;
  }

  const subject =
    (douteux ? "[À vérifier] " : "") +
    (b.subject || "Nouveau message — site U'Fit").toString();
  const replyTo =
    b.Email || b.email || b.contact_email || b.replyto || b["E-mail"] || "";

  const estBonCadeau = /bon cadeau|gift voucher/i.test(subject);

  const skip = new Set([
    "access_key",
    "botcheck",
    "subject",
    "from_name",
    "_next",
    "_json",
    "_t",
    "replyto",
  ]);
  const rows = Object.keys(b)
    .filter((k) => !skip.has(k))
    .map((k) => {
      const raw = Array.isArray(b[k]) ? b[k].join(", ") : b[k] ?? "";
      return `<tr><td style="padding:6px 14px 6px 0;color:#8a857b;vertical-align:top"><strong>${esc(
        k,
      )}</strong></td><td style="padding:6px 0">${esc(String(raw)).replace(
        /\n/g,
        "<br>",
      )}</td></tr>`;
    })
    .join("");

  // Ce que Meghan doit savoir quand le message est douteux.
  const avertissement = !douteux
    ? ""
    : `<p style="background:#faf8f3;border-left:3px solid #C8A96E;padding:12px 14px;margin:0 0 16px;font-size:14px;line-height:1.5"><strong>À vérifier :</strong> ce message ressemble à une publicité, mais il peut venir d'un vrai client. Si c'est un spam, supprimez-le sans cliquer sur les liens.${
        estBonCadeau
          ? `<br><br><strong>L'IBAN n'a pas été envoyé et la vente n'est pas dans l'admin.</strong> Si la demande est sérieuse, répondez à ce mail avec ces coordonnées :<br>Titulaire : ${BANK.holder}<br>IBAN : ${BANK.iban}<br>BIC : ${BANK.bic}<br>Communication : Bon cadeau · nom de l'acheteur`
          : estMariage
            ? "<br><br><strong>La personne n'a pas reçu l'accusé de réception automatique.</strong> Si la demande est sérieuse, appelez-la ou répondez à ce mail."
            : ""
      }</p>`;

  const html = `<div style="font-family:Helvetica,Arial,sans-serif;color:#2b2b2b;max-width:560px">
    <h2 style="color:#8B1A2A;margin:0 0 14px">${esc(subject)}</h2>
    ${avertissement}
    <table style="font-size:15px;line-height:1.5">${rows}</table>
    <p style="margin-top:18px;font-size:12px;color:#a8a8a8">Envoyé depuis le formulaire de ufit.lu.</p>
  </div>`;

  if (!RESEND_API_KEY) {
    res.status(500).json({
      success: false,
      message: "Email non configuré (RESEND_API_KEY manquant).",
    });
    return;
  }

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: replyTo || REPLY_FALLBACK,
        subject,
        html,
      }),
    });
    if (!r.ok) {
      const detail = await r.text();
      res.status(502).json({ success: false, message: "Envoi refusé", detail });
      return;
    }
  } catch (e) {
    res.status(502).json({ success: false, message: "Erreur d'envoi." });
    return;
  }

  // Bon cadeau : l'acheteur reçoit tout de suite l'IBAN, comme pour un
  // abonnement.
  // Demande douteuse : ni IBAN ni enregistrement, Meghan vérifie d'abord.
  if (estBonCadeau && replyTo && !douteux) {
    const acheteur = String(b.Nom || b.Name || b.nom || "").trim();
    const beneficiaire = String(b["Offert à"] || b["For whom"] || "").trim();
    const type = String(b["Type de bon"] || b["Voucher type"] || "").trim();
    const montant = String(b.Montant || b.Amount || "").trim();
    const reference = ["Bon cadeau", acheteur].filter(Boolean).join(" · ");
    const envoi = String(b["Envoi du bon"] || b["Voucher delivery"] || "").toLowerCase();
    const envoiDirect = /bénéficiaire|beneficiaire|recipient/.test(envoi);
    const beneficiaireEmail = String(
      b["E-mail du bénéficiaire"] || b["Recipient email"] || "",
    ).trim();

    await saveGiftVoucher({
      acheteur,
      acheteurEmail: replyTo,
      beneficiaire,
      beneficiaireEmail,
      envoiDirect,
      type,
      montantCents: montantEnCents(type, montant),
      message: String(b.Message || "").trim(),
      reference,
      lang: b["Voucher type"] ? "en" : "fr",
    });
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: FROM,
          to: [replyTo],
          reply_to: REPLY_FALLBACK,
          subject: "Votre bon cadeau U'Fit — coordonnées pour le virement",
          html: giftEmail({ acheteur, beneficiaire, type, montant, reference }),
        }),
      });
    } catch (e) {
      // Un mail de confirmation raté ne doit pas faire échouer la demande :
      // U'Fit a déjà reçu la sienne, Meghan peut relancer à la main.
    }
  }

  // Questionnaire mariage : la personne reçoit un accusé de réception, dans sa langue.
  // Rien si la demande est douteuse, ni si elle n'est pas passée par la page (« _t »).
  const destinataire = String(b.replyto || "").trim();
  if (
    estMariage &&
    !douteux &&
    tConnu &&
    /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(destinataire)
  ) {
    const en = String(b.langue_demande || "").toUpperCase() === "EN";
    try {
      const accuse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: FROM,
          to: [destinataire],
          reply_to: REPLY_FALLBACK,
          subject: en
            ? "We have received your wedding dance request"
            : "Votre demande de danse de mariage est bien arrivée",
          html: weddingEmail({ en, temoins: /témoins/i.test(String(b.subject)) }),
        }),
      });
      if (!accuse.ok) console.error("Accusé mariage refusé par Resend :", accuse.status);
    } catch (e) {
      // U'Fit a déjà reçu la demande : l'accusé raté ne la fait pas échouer.
    }
  }

  // La page de remerciement du bon cadeau promet l'IBAN « d'ici quelques instants » :
  // pour une demande douteuse, on montre la page de remerciement ordinaire.
  const nextFinal =
    estBonCadeau && douteux
      ? next.startsWith("/en/") ? "/en/merci.html" : "/merci.html"
      : next;
  respond(req, res, nextFinal, true);
};
