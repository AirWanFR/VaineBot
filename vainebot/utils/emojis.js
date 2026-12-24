// Les emojis « vainy… » gardent le nom qu'ils ont sur le serveur Discord.
// Emojis du serveur, retrouvés par nom au démarrage, avec un secours Unicode.
const SECOURS = {
  vainyneutre: '🙂',
  vainycontent: '😄',
  vainyclindoeil: '😉',
  vainyreflechit: '🤔',
  vainyendormi: '😴',
  vainysurpris: '😮',
  vainysante: '🍻',
  check: '✅',
  croix: '❌',
  attention: '⚠️',
  info: 'ℹ️',
  cloche: '🔔',
  maintenance: '🛠️'
};

const charges = new Map();

// À appeler une fois le client prêt : la liste des emojis est alors en cache.
function chargerEmojis(client) {
  charges.clear();
  const guild = client.guilds.cache.get(process.env.GUILD_ID);
  const manquants = [];

  for (const nom of Object.keys(SECOURS)) {
    const trouve = guild?.emojis.cache.find(e => e.name === nom && e.available !== false);
    if (trouve) charges.set(nom, trouve.toString());
    else manquants.push(nom);
  }
  return manquants;
}

function emoji(nom) {
  if (!(nom in SECOURS)) throw new Error(`Emoji inconnu : ${nom}`);
  return charges.get(nom) || SECOURS[nom];
}

module.exports = { SECOURS, chargerEmojis, emoji };
