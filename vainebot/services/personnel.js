// Met en forme les données d'Utgard. Les contextes pro / perso / études ne sont jamais mélangés.
const utgard = require('./utgard');
const { creerEmbed } = require('../utils/embeds');

const CONTEXTES = { pro: 'Pro (Inniti)', perso: 'Perso', etudes: 'Études' };
const FUSEAU = 'Europe/Paris';

// Date AAAA-MM-JJ à Paris, décalée de `jours`
function dateParis(jours = 0, maintenant = new Date()) {
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: FUSEAU }).format(maintenant);
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}
const dateFr = iso => iso.split('-').reverse().slice(0, 2).join('/');
const couper = (texte, max) => (texte.length > max ? `${texte.slice(0, max - 1)}…` : texte);
const euros = n => `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n)} €`;

function champs(embed, sections) {
  for (const [name, lignes] of sections) {
    if (lignes.length) embed.addFields({ name, value: couper(lignes.join('\n'), 1024) });
  }
  return embed;
}

function embedAgenda(jour) {
  const embed = creerEmbed('annonce').setTitle(`📅 Agenda du ${dateFr(jour.date || dateParis())}`);
  if (!jour.ok) return embed.setDescription(jour.message || 'Agenda indisponible.');
  const horaire = e => (e.debut ? `\`${e.debut}–${e.fin}\`` : '`journée`');
  const ligne = (e, lieu) => `${horaire(e)} ${e.titre}${lieu ? ` · ${lieu}` : ''}`;
  const agenda = jour.agenda || [];
  champs(embed, [
    ...Object.entries(CONTEXTES).map(([ctx, nom]) => [nom, [
      ...(ctx === 'etudes' ? (jour.cours || []).map(c => ligne(c, c.salle)) : []),
      ...agenda.filter(e => e.ctx === ctx).map(e => ligne(e, e.lieu))
    ]]),
    ['Autres', agenda.filter(e => !(e.ctx in CONTEXTES)).map(e => ligne(e, e.lieu))]
  ]);
  const vide = !embed.data.fields?.length ? '\nRien de prévu.' : '';
  return embed.setDescription(`${jour.label || ''}${jour.stale ? ' · agenda pas à jour' : ''}${vide}` || null);
}

const ligneTache = t => `• ${couper(t.text, 120)}${t.late ? ' ⚠️ en retard' : ''}${t.due ? ` (${dateFr(t.due)})` : ''}`;

// urgentes : seulement ce qui est en retard ou à rendre aujourd'hui
function embedTaches(data, { urgentes = false } = {}) {
  const embed = creerEmbed('annonce').setTitle(urgentes ? '⏰ À ne pas oublier' : '📝 Tâches ouvertes');
  champs(embed, Object.entries(CONTEXTES).map(([ctx, nom]) => {
    const toutes = data.cols?.[ctx] || [];
    const liste = urgentes ? toutes.filter(t => t.late || t.today) : toutes;
    // Les retards d'abord, puis les échéances les plus proches
    const triees = [...liste].sort((a, b) => (b.late - a.late) || (a.due || '9999').localeCompare(b.due || '9999'));
    const lignes = triees.slice(0, 8).map(ligneTache);
    if (triees.length > 8) lignes.push(`… et ${triees.length - 8} autres`);
    return [nom, lignes];
  }));
  if (!embed.data.fields?.length) embed.setDescription(urgentes ? 'Aucun retard, rien à rendre aujourd\'hui.' : 'Aucune tâche ouverte.');
  return embed;
}

function embedBudget(data, mois = dateParis().slice(0, 7)) {
  const lignes = data.budget?.rows || [];
  const total = lignes.find(r => /^total/i.test(String(r[0])));
  const reel = data.months?.[mois] || { cats: {}, depenses: 0, revenus: 0 };
  const prevu = Number(total?.[3]) || 0;
  const embed = creerEmbed('annonce').setTitle(`💰 Budget ${mois.split('-').reverse().join('/')}`);
  const resume = [`Dépensé : **${euros(reel.depenses)}**${prevu ? ` sur ${euros(prevu)} prévus` : ''}`];
  if (prevu) resume.push(`Reste : **${euros(prevu - reel.depenses)}**`);
  if (data.lastOp) resume.push(`Dernière opération saisie : ${dateFr(data.lastOp)}`);
  embed.setDescription(resume.join('\n'));
  const categories = lignes
    .filter(r => r !== total && r[0])
    .map(r => ({ nom: String(r[0]), prevu: Number(r[3]) || 0, reel: reel.cats[r[0]] || 0 }))
    .filter(c => c.reel > 0)
    .sort((a, b) => b.reel - a.reel)
    .map(c => `${c.prevu && c.reel > c.prevu ? '⚠️' : '•'} ${c.nom} : ${euros(c.reel)}${c.prevu ? ` / ${euros(c.prevu)}` : ''}`);
  return champs(embed, [['Par catégorie', categories]]);
}

// Point du matin : agenda du jour + tâches urgentes
async function pointDuJour() {
  const [jour, taches] = await Promise.all([utgard.aujourdhui(), utgard.taches()]);
  return [embedAgenda(jour), embedTaches(taches, { urgentes: true })];
}

module.exports = { CONTEXTES, dateParis, embedAgenda, embedTaches, embedBudget, pointDuJour };
