// Client de l'accès « téléphone » d'Utgard (agenda, tâches, budget, ajout de tâche).
// UTGARD_URL et UTGARD_TOKEN restent dans le .env : le dépôt est public.
// Les messages d'erreur ne contiennent jamais l'adresse ni le jeton (ils finissent dans le salon de logs).
const axios = require('axios');

class UtgardErreur extends Error {}

const configure = () => Boolean(process.env.UTGARD_URL && process.env.UTGARD_TOKEN);

async function appeler(method, chemin, { params, data } = {}) {
  if (!configure()) throw new UtgardErreur('Utgard n\'est pas configuré (UTGARD_URL et UTGARD_TOKEN).');
  let reponse;
  try {
    reponse = await axios({
      method,
      url: process.env.UTGARD_URL.replace(/\/+$/, '') + chemin,
      params,
      data,
      headers: { Cookie: `hubm=${process.env.UTGARD_TOKEN}`, 'x-hub': '1' },
      timeout: 15000,
      maxRedirects: 0,
      proxy: false,
      validateStatus: () => true
    });
  } catch {
    throw new UtgardErreur('Utgard est injoignable : PC éteint, Utgard fermé ou Tailscale coupé.');
  }
  if (reponse.status === 401) throw new UtgardErreur('Utgard refuse le jeton (UTGARD_TOKEN à mettre à jour).');
  if (reponse.status >= 300) throw new UtgardErreur(reponse.data?.error || `Utgard a répondu ${reponse.status}.`);
  return reponse.data;
}

module.exports = {
  UtgardErreur,
  configure,
  aujourdhui: date => appeler('get', '/m/api/today', { params: date ? { date } : undefined }),
  taches: () => appeler('get', '/m/api/tasks'),
  budget: () => appeler('get', '/m/api/budget'),
  ajouterTache: (text, ctx, due) => appeler('post', '/m/api/todo/add', { data: { text, ctx, due: due || '' } })
};
