const utgard = require('../../services/utgard');
const { CONTEXTES } = require('../../services/personnel');
const { succes } = require('../../utils/embeds');
const { commandePerso } = require('../../utils/perso');

module.exports = commandePerso({
  name: 'note',
  description: 'Note une idée ou une tâche dans ta To-Do du vault (privé)',
  options: [
    { name: 'texte', type: 3, required: true, max_length: 300, description: 'Ce que tu veux noter' },
    {
      name: 'contexte', type: 3, required: true, description: 'Pro, perso ou études',
      choices: Object.entries(CONTEXTES).map(([value, name]) => ({ name, value }))
    },
    { name: 'echeance', type: 3, required: false, description: 'AAAA-MM-JJ' }
  ],
  repondreA: async ctx => {
    const ctxChoisi = ctx.options.getString('contexte');
    await utgard.ajouterTache(ctx.options.getString('texte'), ctxChoisi, ctx.options.getString('echeance'));
    return succes(`C'est dans ta To-Do, section ${CONTEXTES[ctxChoisi]}.`);
  }
});
