const { askEscanor } = require('../../services/aiService');
const { creerEmbed, erreur, estSlash, repondre } = require('../../utils/embeds');
const { emoji } = require('../../utils/emojis');
const { signalerErreur } = require('../../utils/logger');

// Stockage en mémoire de l'historique par utilisateur
const userHistories = new Map();
const MAX_HISTORY = 10; // Garder les 10 derniers messages (5 échanges)
const TAILLE_EMBED = 4000; // Discord limite la description à 4096 caractères

module.exports = {
  name: 'escanor',
  description: 'Parler avec Escanor',
  options: [
    {
      name: 'message',
      description: 'Ton message ou ta consigne',
      type: 3, // ApplicationCommandOptionType.String
      required: true
    },
    {
      name: 'complexe',
      description: 'Activer le modèle lourd pour raisonnement',
      type: 5, // ApplicationCommandOptionType.Boolean
      required: false
    }
  ],

  async execute(ctx, args) {
    const slash = estSlash(ctx);
    const prompt = slash ? ctx.options.getString('message') : args.join(' ');
    const isComplex = slash ? ctx.options.getBoolean('complexe') || false : false;
    const userId = (ctx.user || ctx.author).id;

    if (!prompt) {
      return repondre(ctx, erreur('Dis-moi ce que je te sers : `v!escanor ta question`.'), { prive: true });
    }

    // L'IA peut être lente : on montre tout de suite qu'Escanor réfléchit
    let attente;
    if (slash) await ctx.deferReply();
    else attente = await repondre(ctx, creerEmbed('escanor').setDescription(`${emoji('vainyreflechit')} Je réfléchis derrière le comptoir…`));

    if (!userHistories.has(userId)) userHistories.set(userId, []);
    const history = userHistories.get(userId);
    history.push({ role: 'user', content: prompt });
    if (history.length > MAX_HISTORY) history.shift();

    let response;
    try {
      response = await askEscanor(history, isComplex);
    } catch (err) {
      history.pop(); // Retirer la question pour éviter un historique corrompu
      await attente?.delete().catch(() => null);
      return signalerErreur(ctx, err, 'commande escanor');
    }

    history.push({ role: 'assistant', content: response });
    if (history.length > MAX_HISTORY) history.shift();

    const embeds = (response.match(new RegExp(`[\\s\\S]{1,${TAILLE_EMBED}}`, 'g')) || ['…'])
      .map(morceau => creerEmbed('escanor').setDescription(morceau));

    if (slash) await ctx.editReply({ embeds: [embeds[0]] });
    else await attente.edit({ embeds: [embeds[0]] });
    for (const embed of embeds.slice(1)) {
      if (slash) await ctx.followUp({ embeds: [embed] });
      else await ctx.channel.send({ embeds: [embed] });
    }
  }
};
