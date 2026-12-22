// Identifiants Discord : on ne cherche jamais un salon ou un rôle par son nom.
// Ce ne sont pas des secrets. Les jetons restent dans le .env.
require('dotenv').config();

module.exports = {
  salons: {
    annonces: '1285950634411163809',      // 📣│annonces (référence : /annonce publie dans le salon courant)
    logs: process.env.LOG_CHANNEL_ID || '1326690482902007859', // 🛠️│log-vainy
    test: '1461117924302655538',          // 💬│test-vainy
    status: '1461113654723219567',        // 🟢│status-vaineracfr
    // À renseigner : tant que c'est vide, /suggestion prévient que le salon n'est pas configuré.
    suggestions: process.env.SUGGESTIONS_CHANNEL_ID || null
  }
};
