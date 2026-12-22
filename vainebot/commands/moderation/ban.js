const { PermissionFlagsBits } = require('discord.js');
const { creerEmbed, erreur, repondre } = require('../../utils/embeds');
const { signalerErreur } = require('../../utils/logger');

module.exports = {
  name: 'ban',
  description: 'Bannit un utilisateur du serveur.',
  options: [
    {
      name: 'utilisateur',
      description: 'L\'utilisateur à bannir',
      type: 6, // USER
      required: true,
    },
    {
      name: 'raison',
      description: 'La raison du bannissement',
      type: 3, // STRING
      required: false,
    }
  ],
  async execute(interaction) {
    const isInteraction = typeof interaction.isCommand === 'function';

    if (!interaction.member.permissions.has(PermissionFlagsBits.BanMembers)) {
      return repondre(interaction, erreur('Tu n\'as pas la permission de bannir un membre.'), { prive: true });
    }

    let targetUser;
    let reason = 'Aucune raison fournie.';

    if (isInteraction) {
      targetUser = interaction.options.getUser('utilisateur');
      reason = interaction.options.getString('raison') || reason;
    } else {
      targetUser = interaction.mentions.users.first();
      const argsArray = interaction.content.trim().split(/ +/).slice(2);
      if (argsArray.length > 0) reason = argsArray.join(' ');
    }

    if (!targetUser) {
      return repondre(interaction, erreur('Dis-moi qui bannir : `v!ban @Pseudo raison`.'), { prive: true }).catch(() => null);
    }

    const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);

    if (targetMember && !targetMember.bannable) {
      return repondre(interaction, erreur('Je ne peux pas bannir ce membre. Son rôle est trop haut ou il me manque une permission.'), { prive: true });
    }

    try {
      await interaction.guild.members.ban(targetUser, { reason });
      const embed = creerEmbed('succes')
        .setTitle('⛔ Bannissement')
        .setDescription(`**${targetUser.tag}** ne passera plus la porte de la Taverne.`)
        .addFields({ name: 'Raison', value: reason });

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      await signalerErreur(interaction, error, 'commande ban');
    }
  }
};
