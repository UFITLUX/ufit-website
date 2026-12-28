// U'Fit — la page du bon cadeau suit la période du bandeau de Noël.
//
// Du 1er novembre au 25 décembre inclus, elle s'ouvre normalement. Le reste de
// l'année, elle renvoie vers l'accueil. Rien à faire d'une année sur l'autre.
// Demandé par Julien le 28/12/2026.
//
// ⚠️ Mêmes dates que l'opération « noel » de promo.js : si on déplace la
// période, la changer aux deux endroits.
const DU = "11-01";
const AU = "12-25"; // ouverte le 25, fermée le 26

export const config = {
  matcher: ["/cadeau.html", "/en/cadeau.html"],
};

// Date du jour au Luxembourg, en "MM-JJ".
function jourAuLuxembourg(date) {
  const p = {};
  for (const x of new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Luxembourg",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)) {
    p[x.type] = x.value;
  }
  return p.month + "-" + p.day;
}

export default function middleware(request) {
  const jour = jourAuLuxembourg(new Date());
  if (jour >= DU && jour <= AU) {
    // On laisse la page s'afficher.
    return new Response(null, { headers: { "x-middleware-next": "1" } });
  }
  const en = new URL(request.url).pathname.startsWith("/en/");
  // Renvoi temporaire et jamais gardé en mémoire : la page revient chaque année.
  return new Response(null, {
    status: 307,
    headers: { Location: en ? "/en" : "/", "Cache-Control": "no-store" },
  });
}
