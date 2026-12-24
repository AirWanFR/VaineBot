const utgard = require('../../services/utgard');
const { embedBudget } = require('../../services/personnel');
const { commandePerso } = require('../../utils/perso');

module.exports = commandePerso({
  name: 'budget',
  description: 'Le point sur ton budget du mois (privé)',
  repondreA: async () => embedBudget(await utgard.budget())
});
