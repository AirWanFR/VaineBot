const { creerEmbed } = require('../../utils/embeds');
const { emoji } = require('../../utils/emojis');

module.exports = {
  name: 'serverinfo',
  description: 'Affiche les informations relatives au serveur.',
  async execute(interaction) {
    // Fonctionne pour Slash (interaction) et Prefix (message)

    const guild = interaction.guild;
    const owner = await guild.fetchOwner();

    const embed = creerEmbed('annonce')
      .setTitle(`${emoji('info')} ${guild.name}`)
      .setThumbnail(guild.iconURL({ dynamic: true }))
      .addFields(
        { name: '👑 Propriétaire', value: owner.user.tag, inline: true },
        { name: '👥 Membres', value: `${guild.memberCount}`, inline: true },
        { name: '📅 Date de création', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
        { name: '💬 Salons', value: `${guild.channels.cache.size}`, inline: true },
        { name: '🎭 Rôles', value: `${guild.roles.cache.size}`, inline: true },
        { name: '🌟 Boosts', value: `Niveau ${guild.premiumTier} (${guild.premiumSubscriptionCount || 0} boosts)`, inline: true }
      );

    await interaction.reply({ embeds: [embed] });
  }
};
