const { PermissionFlagsBits } = require('discord.js');
const { succes, erreur, repondre } = require('../../utils/embeds');
const { signalerErreur } = require('../../utils/logger');

module.exports = {
  name: 'clear',
  description: 'Supprime un certain nombre de messages.',
  options: [
    {
      name: 'montant',
      description: 'Nombre de messages à supprimer (1-100)',
      type: 4, // INTEGER
      required: true,
    }
  ],
  async execute(interaction) {
    if (!interaction.isCommand || !interaction.isCommand()) {
      return repondre(interaction, erreur('Cette commande marche seulement avec `/clear`.'), { prive: true }).catch(() => null);
    }

    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return repondre(interaction, erreur('Tu n\'as pas la permission de supprimer des messages.'), { prive: true });
    }

    const amount = interaction.options.getInteger('montant');

    if (amount < 1 || amount > 100) {
      return repondre(interaction, erreur('Choisis un nombre entre 1 et 100.'), { prive: true });
    }

    try {
      const messages = await interaction.channel.bulkDelete(amount, true);
      const embed = succes(`Coup de chiffon sur le comptoir. Messages supprimés : **${messages.size}**.`);

      const reply = await interaction.reply({ embeds: [embed], fetchReply: true });
      setTimeout(() => reply.delete().catch(() => null), 5000);
    } catch (error) {
      await signalerErreur(interaction, error, 'commande clear');
    }
  }
};
