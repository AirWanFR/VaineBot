const utgard = require('../../services/utgard');
const { dateParis, embedAgenda } = require('../../services/personnel');
const { commandePerso } = require('../../utils/perso');

module.exports = commandePerso({
  name: 'agenda',
  description: 'Ton agenda (privé)',
  options: [{
    name: 'jour', type: 3, required: false, description: 'Aujourd\'hui par défaut',
    choices: [{ name: 'Aujourd\'hui', value: '0' }, { name: 'Demain', value: '1' }]
  }],
  repondreA: async ctx => embedAgenda(await utgard.aujourdhui(dateParis(Number(ctx.options.getString('jour')) || 0)))
});
