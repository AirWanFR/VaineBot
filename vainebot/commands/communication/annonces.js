const { PermissionsBitField } = require('discord.js');
const { creerEmbed, succes, erreur, estSlash, repondre } = require('../../utils/embeds');

module.exports = {
  name: 'annonce',
  description: 'Publie une annonce de la Taverne dans ce salon',
  options: [
    {
      name: 'message',
      type: 3,
      description: 'Le contenu de l\'annonce',
      required: true
    }
  ],
  async execute(ctx, args, client) {
    const slash = estSlash(ctx);
    const content = slash ? ctx.options.getString('message') : args.join(' ');

    if (!ctx.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
      return repondre(ctx, erreur('Tu n\'as pas la permission de publier une annonce.'), { prive: true });
    }
    if (!content) {
      return repondre(ctx, erreur('Il manque le texte : `v!annonce ton message`.'), { prive: true });
    }

    const auteur = ctx.user || ctx.author;
    const embed = creerEmbed('annonce')
      .setAuthor({ name: `Par ${auteur.tag}`, iconURL: auteur.displayAvatarURL() })
      .setTitle('📣 Annonce de la Taverne')
      .setDescription(content);

    await ctx.channel.send({ embeds: [embed] });
    if (slash) await repondre(ctx, succes('Annonce publiée.'), { prive: true });
    else if (ctx.deletable) await ctx.delete().catch(() => null);
  }
};
