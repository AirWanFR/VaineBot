const { creerEmbed, erreur, repondre } = require('../../utils/embeds');
const { emoji } = require('../../utils/emojis');

module.exports = {
  name: 'userinfo',
  description: 'Affiche la fiche d\'un membre',
  options: [
    {
      name: 'utilisateur',
      description: 'Le membre à afficher',
      type: 6, // USER
      required: true,
    }
  ],
  async execute(interaction) {
    const isInteraction = typeof interaction.isCommand === 'function';

    let user;
    if (isInteraction) {
      user = interaction.options.getUser('utilisateur');
    } else {
      user = interaction.mentions.users.first();
    }

    if (!user) {
      return repondre(interaction, erreur('Dis-moi de qui tu parles : `v!userinfo @Pseudo`.'), { prive: true }).catch(() => null);
    }

    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    const infoEmbed = creerEmbed('annonce')
      .setTitle(`${emoji('info')} Fiche de ${user.username}`)
      .setThumbnail(user.displayAvatarURL({ dynamic: true }))
      .addFields(
        { name: '🆔 Identifiant', value: `\`${user.id}\``, inline: true },
        { name: '👤 Pseudo', value: `${user.tag}`, inline: true },
        { name: '📅 Inscription Discord', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:f> (<t:${Math.floor(user.createdTimestamp / 1000)}:R>)`, inline: false },
        { name: '🤖 Type', value: user.bot ? 'Bot' : 'Humain', inline: true }
      );

    if (member) {
      infoEmbed.addFields(
        { name: '📥 Arrivée à la Taverne', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:f> (<t:${Math.floor(member.joinedTimestamp / 1000)}:R>)`, inline: false },
        { name: '🎭 Rôle principal', value: `${member.roles.highest}`, inline: true }
      );
    }

    await interaction.reply({ embeds: [infoEmbed] });
  }
};
