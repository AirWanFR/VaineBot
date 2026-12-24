const { salons } = require('../config/discord');
const { creerEmbed, erreur, repondre, MESSAGE_ERREUR } = require('./embeds');

const LIMITE_DESCRIPTION = 4096;

// type : 'annonce' | 'escanor' | 'succes' | 'erreur' (voir utils/embeds.js)
async function log(client, title, description, type = 'annonce') {
  try {
    const channel = await client.channels.fetch(salons.logs);
    if (!channel) return;
    const embed = creerEmbed(type)
      .setTitle(title)
      .setDescription(description.slice(0, LIMITE_DESCRIPTION));
    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error('[Escanor] Envoi dans le salon de logs impossible :', err.message);
  }
}

// Le détail technique va dans la console et le salon de logs, jamais dans le salon public.
async function consignerErreur(client, err, contexte) {
  console.error(`[Escanor] Erreur (${contexte}) :`, err);
  await log(client, '🛠️ Erreur technique', `**Où :** ${contexte}\n\`\`\`\n${String(err?.message || err).slice(0, 1500)}\n\`\`\``, 'erreur');
}

async function signalerErreur(ctx, err, contexte) {
  await repondre(ctx, erreur(MESSAGE_ERREUR), { prive: true }).catch(() => null);
  await consignerErreur(ctx.client, err, contexte);
}

module.exports = { log, consignerErreur, signalerErreur };
