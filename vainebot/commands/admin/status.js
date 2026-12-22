const { creerEmbed, estSlash } = require('../../utils/embeds');
const { emoji } = require('../../utils/emojis');
const { consignerErreur } = require('../../utils/logger');
const axios = require('axios');

module.exports = {
  name: 'status',
  description: 'Vérifie si vainerac.fr est en ligne',
  async execute(ctx, args, client) {
    const url = 'https://vainerac.fr';
    
    const processingEmbed = creerEmbed('annonce')
      .setDescription(`${emoji('vainyreflechit')} Je vais voir si vainerac.fr répond…`);
    
    const msg = await ctx.reply({ embeds: [processingEmbed] });
    const modifier = embed => estSlash(ctx)
      ? ctx.editReply({ embeds: [embed] })
      : msg.edit({ embeds: [embed] });

    const startTime = Date.now();

    try {
      const response = await axios.get(url, { timeout: 5000 });
      const responseTime = Date.now() - startTime;

      const successEmbed = creerEmbed('succes')
        .setTitle(`${emoji('check')} Vainerac.fr est en ligne`)
        .setThumbnail(client.user.displayAvatarURL())
        .addFields(
          { name: '🔌 Connexion', value: '🟢 En ligne', inline: true },
          { name: '⚡ Latence', value: `\`${responseTime}ms\``, inline: true },
          { name: '📄 Code HTTP', value: `\`${response.status} OK\``, inline: true }
        );

      await modifier(successEmbed);

    } catch (error) {
      const errorEmbed = creerEmbed('erreur')
        .setTitle(`${emoji('attention')} Vainerac.fr ne répond pas`)
        .setDescription('La porte reste fermée. Réessaie dans un instant.');

      await modifier(errorEmbed);
      await consignerErreur(client, error, 'commande status');
    }
  }
};
