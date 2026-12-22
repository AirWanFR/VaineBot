const { PermissionFlagsBits } = require('discord.js');
const { creerEmbed, erreur, repondre } = require('../../utils/embeds');
const { signalerErreur } = require('../../utils/logger');

module.exports = {
  name: 'kick',
  description: 'Expulse un utilisateur du serveur.',
  options: [
    {
      name: 'utilisateur',
      description: 'L\'utilisateur à expulser',
      type: 6, // USER
      required: true,
    },
    {
      name: 'raison',
      description: 'La raison de l\'expulsion',
      type: 3, // STRING
      required: false,
    }
  ],
  async execute(interaction) {
    const isInteraction = typeof interaction.isCommand === 'function';

    if (!interaction.member.permissions.has(PermissionFlagsBits.KickMembers)) {
      return repondre(interaction, erreur('Tu n\'as pas la permission d\'expulser un membre.'), { prive: true });
    }

    let targetUser;
    let reason = 'Aucune raison fournie.';

    if (isInteraction) {
      targetUser = interaction.options.getUser('utilisateur');
      reason = interaction.options.getString('raison') || reason;
    } else {
      targetUser = interaction.mentions.users.first();
      // Le reste du message (après v!kick @user) est la raison
      const argsArray = interaction.content.trim().split(/ +/).slice(2);
      if (argsArray.length > 0) reason = argsArray.join(' ');
    }

    if (!targetUser) {
      return repondre(interaction, erreur('Dis-moi qui expulser : `v!kick @Pseudo raison`.'), { prive: true }).catch(() => null);
    }

    const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);

    if (!targetMember) {
      return repondre(interaction, erreur('Je ne trouve pas ce membre sur le serveur.'), { prive: true });
    }

    if (!targetMember.kickable) {
      return repondre(interaction, erreur('Je ne peux pas expulser ce membre. Son rôle est trop haut ou il me manque une permission.'), { prive: true });
    }

    try {
      await targetMember.kick(reason);
      const embed = creerEmbed('succes')
        .setTitle('🔨 Expulsion')
        .setDescription(`**${targetUser.tag}** a été raccompagné à la porte de la Taverne.`)
        .addFields({ name: 'Raison', value: reason });

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      await signalerErreur(interaction, error, 'commande kick');
    }
  }
};
