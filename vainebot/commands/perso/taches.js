const utgard = require('../../services/utgard');
const { embedTaches } = require('../../services/personnel');
const { commandePerso } = require('../../utils/perso');

module.exports = commandePerso({
  name: 'taches',
  description: 'Tes tâches ouvertes (privé)',
  options: [{ name: 'urgentes', type: 5, required: false, description: 'Seulement les retards et le jour même' }],
  repondreA: async ctx => embedTaches(await utgard.taches(), { urgentes: ctx.options.getBoolean('urgentes') || false })
});
