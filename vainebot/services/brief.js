// Point du matin en message privé. Heure de Paris : BRIEF_HEURE (07:30 par défaut, « off » pour couper).
// Si le PC est éteint, nouvel essai toutes les 5 minutes pendant 4 heures.
const { proprietaire } = require('../config/discord');
const utgard = require('./utgard');
const { dateParis, pointDuJour } = require('./personnel');

const FENETRE = 4 * 60;
const minutes = hhmm => {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const heureParis = d => d.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });

function creerBrief(client, heure = process.env.BRIEF_HEURE || '07:30') {
  const debut = minutes(heure);
  if (debut === null) return null;
  let envoye = null;

  return async function verifier(maintenant = new Date()) {
    const ecoule = minutes(heureParis(maintenant)) - debut;
    const jour = dateParis(0, maintenant);
    if (ecoule < 0 || ecoule >= FENETRE || envoye === jour) return false;
    try {
      const user = await client.users.fetch(proprietaire);
      const salon = await user.createDM();
      // Après un redémarrage, on regarde si le point du jour est déjà parti
      const titre = `☀️ Point du ${jour.split('-').reverse().join('/')}`;
      const anciens = await salon.messages.fetch({ limit: 10 });
      if ([...anciens.values()].some(m => m.content === titre)) { envoye = jour; return false; }
      await salon.send({ content: titre, embeds: await pointDuJour() });
      envoye = jour;
      return true;
    } catch (err) {
      console.error('[Escanor] Point du matin non envoyé :', err.message);
      return false;
    }
  };
}

function demarrerBrief(client) {
  if (!utgard.configure()) return;
  const verifier = creerBrief(client);
  if (!verifier) return;
  verifier();
  setInterval(() => verifier(), 5 * 60 * 1000);
}

module.exports = { creerBrief, demarrerBrief };
