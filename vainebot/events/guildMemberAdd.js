const { log } = require('../utils/logger');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member, client) {
    await log(
      client,
      '👋 Nouvelle tête à la Taverne',
      `${member.user.tag} (\`${member.id}\`) a rejoint le serveur.`,
      'succes'
    );
  }
};
