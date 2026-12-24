// Charte de La Taverne : seul endroit où l'on définit couleurs, footer et message d'erreur.
const { EmbedBuilder, MessageFlags } = require('discord.js');
const { emoji } = require('./emojis');

const COULEURS = {
  annonce: '#E8A33D', // ambre : annonces, accueil, aide, informations
  mimir: '#A78BFA',   // violet : réponses de Mimir, l'IA
  succes: '#6F8F4E',  // vert houblon
  erreur: '#9C3A47'   // rouge vin : erreurs et alertes
};
const FOOTER = 'Escanor • La Taverne';
const MESSAGE_ERREUR = 'Oups, j\'ai renversé la chope. Réessaie dans un instant.';

function creerEmbed(type = 'annonce') {
  if (!(type in COULEURS)) throw new Error(`Type d'embed inconnu : ${type}`);
  return new EmbedBuilder()
    .setColor(COULEURS[type])
    .setFooter({ text: FOOTER })
    .setTimestamp();
}

const succes = texte => creerEmbed('succes').setDescription(`${emoji('check')} ${texte}`);
const erreur = texte => creerEmbed('erreur').setDescription(`${emoji('croix')} ${texte}`);

// Vrai pour une commande slash, faux pour un message préfixé
const estSlash = ctx => typeof ctx.isCommand === 'function';

// Répond à une commande slash ou à un message, même si une réponse est déjà partie.
async function repondre(ctx, embed, { prive = false } = {}) {
  const payload = { embeds: [embed] };
  if (!estSlash(ctx)) return ctx.reply(payload);
  if (ctx.deferred && !ctx.replied) return ctx.editReply(payload);
  if (prive) payload.flags = MessageFlags.Ephemeral;
  return ctx.replied ? ctx.followUp(payload) : ctx.reply(payload);
}

module.exports = { COULEURS, FOOTER, MESSAGE_ERREUR, creerEmbed, succes, erreur, estSlash, repondre };
