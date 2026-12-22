const { creerEmbed } = require('../../utils/embeds');

module.exports = {
  name: 'stats',
  description: 'Affiche les statistiques du serveur',
  async execute(interaction) {
    const guild = interaction.guild;

    const embed = creerEmbed('annonce')
      .setTitle(`📊 Statistiques de ${guild.name}`)
      .addFields(
        { name: 'Membres', value: `${guild.memberCount}`, inline: true },
        { name: 'Salons', value: `${guild.channels.cache.size}`, inline: true },
        { name: 'Rôles', value: `${guild.roles.cache.size}`, inline: true },
        { name: 'Création', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
      )
      .setThumbnail(guild.iconURL());

    await interaction.reply({ embeds: [embed] });
  }
};
