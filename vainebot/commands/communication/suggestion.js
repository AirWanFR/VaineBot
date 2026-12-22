const { salons } = require('../../config/discord');
const { creerEmbed, succes, erreur, estSlash, repondre } = require('../../utils/embeds');

module.exports = {
  name: 'suggestion',
  description: 'Soumets une suggestion pour améliorer le serveur',
  options: [
    {
      name: 'contenu',
      type: 3,
      description: 'Ta suggestion',
      required: true
    }
  ],
  async execute(ctx, args, client) {
    const contenu = estSlash(ctx) ? ctx.options.getString('contenu') : args.join(' ');

    if (!contenu || contenu.length < 3) {
      return repondre(ctx, erreur('Ta suggestion est trop courte. Donne-moi un peu plus de détails.'), { prive: true });
    }

    if (!salons.suggestions) {
      return repondre(ctx, erreur('Le salon des suggestions n\'est pas encore configuré. Préviens un Garde.'), { prive: true });
    }

    const auteur = ctx.user || ctx.author;
    const embed = creerEmbed('annonce')
      .setAuthor({ name: `Suggestion de ${auteur.tag}`, iconURL: auteur.displayAvatarURL() })
      .setTitle('💡 Nouvelle suggestion')
      .setDescription(contenu);

    // Salon supprimé ou inaccessible : l'erreur remonte à index.js, qui la consigne
    const salon = await client.channels.fetch(salons.suggestions);
    await salon.send({ embeds: [embed] });
    await repondre(ctx, succes('Suggestion envoyée. Merci, je la pose sur le comptoir !'), { prive: true });
  }
};
