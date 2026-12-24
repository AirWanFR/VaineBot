// Garde commune aux commandes personnelles : propriétaire seulement, en slash, réponse visible de lui seul.
const { MessageFlags } = require('discord.js');
const { proprietaire } = require('../config/discord');
const { UtgardErreur } = require('../services/utgard');
const { erreur, estSlash, repondre } = require('./embeds');
const { signalerErreur } = require('./logger');

function commandePerso(commande) {
  return {
    ...commande,
    hidden: true, // absente de /help
    async execute(ctx) {
      if ((ctx.user || ctx.author).id !== proprietaire) {
        return repondre(ctx, erreur('Cette commande est réservée à Erwan.'), { prive: true });
      }
      // Une commande préfixée répondrait à la vue de tous
      if (!estSlash(ctx)) return repondre(ctx, erreur(`C'est personnel : passe par \`/${commande.name}\`.`));

      await ctx.deferReply({ flags: MessageFlags.Ephemeral });
      try {
        await repondre(ctx, await commande.repondreA(ctx));
      } catch (err) {
        if (err instanceof UtgardErreur) return repondre(ctx, erreur(err.message));
        await signalerErreur(ctx, err, `/${commande.name}`);
      }
    }
  };
}

module.exports = { commandePerso };
