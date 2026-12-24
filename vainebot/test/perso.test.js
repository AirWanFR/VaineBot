// Commandes personnelles : faux serveur Utgard en local, aucun jeton Discord.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { proprietaire } = require('../config/discord');
const { dateParis, embedAgenda, embedTaches, embedBudget } = require('../services/personnel');
const { creerBrief } = require('../services/brief');
const utgard = require('../services/utgard');

console.error = () => {};
const recues = [];
const reponses = {
  '/m/api/today': { ok: true, date: '2026-01-05', label: 'En entreprise', cours: [], agenda: [{ debut: '09:00', fin: '10:00', titre: 'Point', ctx: 'pro' }] },
  '/m/api/tasks': { cols: { pro: [{ text: 'Rapport', late: true, due: '2026-01-01' }], perso: [{ text: 'Courses', late: false, today: false }], etudes: [] } },
  '/m/api/budget': { budget: { rows: [['Courses', 0, 0, 200], ['Total', 0, 0, 1000]] }, months: {} },
  '/m/api/todo/add': { ok: true }
};
let serveur;

test.before(async () => {
  serveur = http.createServer((req, res) => {
    const chemin = req.url.split('?')[0];
    recues.push({ chemin, headers: req.headers });
    const ok = req.headers.cookie === 'hubm=jeton-test';
    res.writeHead(ok ? 200 : 401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(ok ? reponses[chemin] : { error: 'Non appairé' }));
  });
  await new Promise(r => serveur.listen(0, '127.0.0.1', r));
  process.env.UTGARD_URL = `http://127.0.0.1:${serveur.address().port}`;
  process.env.UTGARD_TOKEN = 'jeton-test';
});
test.after(() => serveur.close());

function slash(id, options = {}) {
  const envois = [];
  const ctx = {
    user: { id }, client: {}, isCommand: () => true, deferred: false, replied: false,
    options: { getString: n => options[n] ?? null, getBoolean: n => options[n] ?? null },
    deferReply: async p => { ctx.deferred = true; ctx.flags = p?.flags; },
    reply: async p => { envois.push(p); },
    editReply: async p => { ctx.replied = true; envois.push(p); }
  };
  return { ctx, envois };
}
const texte = envois => JSON.stringify(envois);

for (const nom of ['agenda', 'taches', 'budget', 'note']) {
  const cmd = require(`../commands/perso/${nom}`);

  test(`/${nom} : réponse privée pour le propriétaire`, async () => {
    const { ctx, envois } = slash(proprietaire, { texte: 'Idée', contexte: 'perso' });
    await cmd.execute(ctx);
    assert.equal(ctx.flags, 64);
    assert.equal(envois.length, 1);
  });

  test(`/${nom} : refusée à un autre, sans appeler Utgard`, async () => {
    const avant = recues.length;
    const { ctx, envois } = slash('42', { texte: 'Idée', contexte: 'perso' });
    await cmd.execute(ctx);
    assert.equal(recues.length, avant);
    assert.match(texte(envois), /réservée/);
  });
}

test('jeton refusé : message clair, sans adresse ni jeton', async () => {
  process.env.UTGARD_TOKEN = 'mauvais';
  try {
    await assert.rejects(utgard.taches(), e => /UTGARD_TOKEN/.test(e.message) && !e.message.includes('127.0.0.1'));
  } finally { process.env.UTGARD_TOKEN = 'jeton-test'; }
});

test('les contextes restent séparés, les urgences sont filtrées', () => {
  const champs = embedTaches(reponses['/m/api/tasks']).data.fields;
  assert.deepEqual(champs.map(c => c.name), ['Pro (Inniti)', 'Perso']);
  assert.deepEqual(embedTaches(reponses['/m/api/tasks'], { urgentes: true }).data.fields.map(c => c.name), ['Pro (Inniti)']);
  assert.equal(embedAgenda(reponses['/m/api/today']).data.fields[0].name, 'Pro (Inniti)');
  assert.match(embedBudget(reponses['/m/api/budget']).data.description, /sur 1.000 € prévus/);
  assert.equal(dateParis(1, new Date('2026-01-31T12:00:00Z')), '2026-02-01');
});

test('point du matin : à l\'heure, une seule fois, même après redémarrage', async () => {
  const envois = [];
  const salon = {
    messages: { fetch: async () => new Map(envois.map((m, i) => [i, m])) },
    send: async m => { envois.push(m); }
  };
  const client = { users: { fetch: async () => ({ createDM: async () => salon }) } };
  const brief = creerBrief(client, '07:30');
  assert.equal(await brief(new Date('2026-01-05T05:00:00Z')), false); // 06:00 à Paris
  assert.equal(await brief(new Date('2026-01-05T06:31:00Z')), true);
  assert.equal(await brief(new Date('2026-01-05T06:36:00Z')), false);
  assert.equal(await creerBrief(client, '07:30')(new Date('2026-01-05T07:00:00Z')), false);
  assert.equal(envois.length, 1);
  assert.equal(creerBrief(client, 'off'), null);
});
