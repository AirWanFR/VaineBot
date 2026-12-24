// Exécute les commandes avec de faux contextes Discord : aucun réseau, aucun jeton.
process.env.GUILD_ID = 'guilde-test';
process.env.LOG_CHANNEL_ID = 'salon-logs';
delete process.env.SUGGESTIONS_CHANNEL_ID;

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { Collection } = require('discord.js');
const { COULEURS, FOOTER, MESSAGE_ERREUR, creerEmbed } = require('../utils/embeds');
const { SECOURS, chargerEmojis, emoji } = require('../utils/emojis');

console.error = () => {}; // Les erreurs provoquées ici sont volontaires

const racine = path.join(__dirname, '..');
const lister = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(f =>
  f.isDirectory() ? lister(path.join(dir, f.name)) : f.name.endsWith('.js') ? [path.join(dir, f.name)] : []);

const commandes = new Collection();
for (const fichier of lister(path.join(racine, 'commands'))) {
  const cmd = require(fichier);
  cmd.category = path.basename(path.dirname(fichier));
  commandes.set(cmd.name, cmd);
}

const couleur = hex => parseInt(hex.slice(1), 16);
const json = e => (e.toJSON ? e.toJSON() : e);

function contexte({ slash, options = {}, permissions = true, id = '42' }) {
  const publics = []; // tout ce qui part dans le salon ou en réponse
  const logs = [];
  const reponse = {
    createdTimestamp: 20,
    edit: async p => { publics.push(p); return reponse; },
    delete: async () => {},
    createMessageComponentCollector: () => ({ on() {} })
  };
  const envoyer = async p => { publics.push(p); return reponse; };
  const user = {
    id, tag: 'Test', username: 'Test', bot: false, createdTimestamp: 0,
    displayAvatarURL: () => 'https://example.com/a.png'
  };
  const member = {
    permissions: { has: () => permissions }, roles: { cache: new Map(), highest: 'role' },
    joinedTimestamp: 0, bannable: true, kickable: true, kick: async () => {}
  };
  const client = {
    user, commands: commandes,
    channels: { fetch: async () => ({ send: async p => { logs.push(p); } }) }
  };
  const guild = {
    name: 'La Taverne', memberCount: 1, createdTimestamp: 0, premiumTier: 0,
    iconURL: () => 'https://example.com/g.png', fetchOwner: async () => ({ user }),
    channels: { cache: new Map() }, roles: { cache: new Map() },
    members: { fetch: async () => member, ban: async () => {} }
  };
  const ctx = {
    client, guild, member, createdTimestamp: 0, reply: envoyer,
    channel: { send: envoyer, bulkDelete: async n => ({ size: n }) }
  };
  if (slash) {
    const lire = n => options[n] ?? null;
    Object.assign(ctx, {
      user, isCommand: () => true, deferred: false, replied: false,
      options: { getString: lire, getBoolean: lire, getInteger: lire, getUser: n => (options[n] ? user : null) },
      deferReply: async () => { ctx.deferred = true; },
      reply: async p => { assert.ok(!ctx.replied && !ctx.deferred, 'double réponse'); ctx.replied = true; return envoyer(p); },
      editReply: async p => { ctx.replied = true; return envoyer(p); },
      followUp: envoyer
    });
  } else {
    Object.assign(ctx, { author: user, content: 'v!cmd @Test raison', deletable: true, delete: async () => {}, mentions: { users: new Collection([['42', user]]) } });
  }
  return { ctx, client, publics, logs };
}

const embedsDe = envois => envois.flatMap(p => p.embeds || []).map(json);
function verifierCharte(envois) {
  for (const e of embedsDe(envois)) {
    assert.ok(Object.values(COULEURS).map(couleur).includes(e.color), `couleur hors charte : ${e.color}`);
    assert.equal(e.footer?.text, FOOTER);
  }
}

test('couleurs de la charte', () => {
  assert.deepEqual(COULEURS, { annonce: '#E8A33D', escanor: '#A78BFA', succes: '#6F8F4E', erreur: '#9C3A47' });
  assert.throws(() => creerEmbed('cyan'));
});

test('couleurs et embeds définis seulement dans le module partagé, ancienne identité absente', () => {
  for (const f of [path.join(racine, 'index.js'), ...['commands', 'events', 'services', 'utils'].flatMap(d => lister(path.join(racine, d)))]) {
    const code = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(code, /R1-?D1|r1!|TRANSMISSION OFFICIELLE/i, f);
    if (path.basename(f) === 'embeds.js') continue;
    assert.doesNotMatch(code, /new EmbedBuilder|\.setColor\(/, f);
  }
});

test('emojis : serveur si présents, Unicode sinon', () => {
  const cache = new Collection([['1', { name: 'check', available: true, toString: () => '<:check:1>' }]]);
  const manquants = chargerEmojis({ guilds: { cache: new Map([['guilde-test', { emojis: { cache } }]]) } });
  assert.equal(emoji('check'), '<:check:1>');
  assert.equal(emoji('croix'), SECOURS.croix);
  assert.equal(manquants.length, 12);
  assert.equal(chargerEmojis({ guilds: { cache: new Map() } }).length, 13);
  assert.equal(emoji('check'), SECOURS.check);
});

const options = {
  message: 'Bonjour', contenu: 'Une idée', utilisateur: true, montant: 5, tache: 'Laver les chopes'
};
global.fetch = async () => ({ ok: true, json: async () => ({ message: { content: 'x'.repeat(4500) } }) });
require('axios').get = async () => ({ status: 200 });

for (const [nom, cmd] of commandes) {
  for (const slash of [true, false]) {
    test(`${slash ? '/' : 'v!'}${nom} répond dans la charte`, async () => {
      const { ctx, client, publics } = contexte({ slash, options });
      await cmd.execute(ctx, ['Bonjour', 'Taverne'], client);
      assert.ok(publics.length > 0);
      verifierCharte(publics);
    });
  }
}

test('/annonce : titre, ambre, auteur', async () => {
  const { ctx, client, publics } = contexte({ slash: true, options });
  await commandes.get('annonce').execute(ctx, [], client);
  const e = json(publics[0].embeds[0]);
  assert.equal(e.title, '📣 Annonce de la Taverne');
  assert.equal(e.color, couleur(COULEURS.annonce));
  assert.equal(e.author.name, 'Par Test');
});

test('/escanor : violet, réponse longue découpée', async () => {
  const { ctx, client, publics } = contexte({ slash: true, options });
  await commandes.get('escanor').execute(ctx, [], client);
  const embeds = embedsDe(publics);
  assert.equal(embeds.length, 2);
  assert.ok(embeds.every(e => e.color === couleur(COULEURS.escanor)));
});

test('v!help : 5 boutons par ligne au maximum pour le staff', async () => {
  const { ctx, client, publics } = contexte({ slash: false });
  await commandes.get('help').execute(ctx, [], client);
  const lignes = publics[0].components.map(json);
  assert.ok(lignes.length <= 5 && lignes.every(l => l.components.length >= 1 && l.components.length <= 5));
});

test('v!todo sans texte affiche la liste, même vide', async () => {
  for (const id of ['42', '43']) {
    const { ctx, client, publics } = contexte({ slash: false, id });
    await commandes.get('todo').execute(ctx, [], client);
    verifierCharte(publics);
  }
});

test('erreur : message simple dans le salon, détail dans les logs', async () => {
  const secours = global.fetch;
  global.fetch = async () => { throw new Error('DETAIL_TECHNIQUE'); };
  try {
    for (const slash of [true, false]) {
      const { ctx, client, publics, logs } = contexte({ slash, options });
      await commandes.get('escanor').execute(ctx, ['Bonjour'], client);
      assert.ok(JSON.stringify(publics).includes(MESSAGE_ERREUR));
      assert.ok(!JSON.stringify(publics).includes('DETAIL_TECHNIQUE'));
      assert.ok(JSON.stringify(logs).includes('DETAIL_TECHNIQUE'));
      verifierCharte([...publics, ...logs]);
    }
  } finally { global.fetch = secours; }
});

test('/status en échec : détail absent du salon', async () => {
  require('axios').get = async () => { throw new Error('DETAIL_TECHNIQUE'); };
  const { ctx, client, publics, logs } = contexte({ slash: true });
  await commandes.get('status').execute(ctx, [], client);
  assert.ok(!JSON.stringify(publics).includes('DETAIL_TECHNIQUE'));
  assert.ok(JSON.stringify(logs).includes('DETAIL_TECHNIQUE'));
});

test('refus de permission', async () => {
  for (const nom of ['annonce', 'reglement', 'ban', 'kick', 'clear']) {
    const { ctx, client, publics } = contexte({ slash: true, options, permissions: false });
    await commandes.get(nom).execute(ctx, [], client);
    assert.equal(publics.length, 1);
    assert.equal(json(publics[0].embeds[0]).color, couleur(COULEURS.erreur));
    assert.equal(publics[0].flags, 64);
  }
});
