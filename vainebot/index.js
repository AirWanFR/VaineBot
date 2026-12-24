const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const axios = require('axios');
const express = require('express');
const crypto = require('crypto');
require('dotenv').config();

const { Client, GatewayIntentBits, Collection, ActivityType, REST, Routes, Partials } = require('discord.js');
const { salons } = require('./config/discord');
const { creerEmbed } = require('./utils/embeds');
const { chargerEmojis, emoji } = require('./utils/emojis');
const { signalerErreur } = require('./utils/logger');

const app = express();
// Support des corps de requête JSON
app.use(express.json());
const PORT = process.env.PORT_TS || 3000;
const ETS2_PORT = 53697; // Port dédié et sécurisé pour la télémétrie
const API_KEY = process.env.API_KEY; // Clé d'authentification pour l'API de synchronisation

// Comparaison à temps constant de deux chaînes (évite les attaques par mesure de temps)
function safeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

const ets2App = express();
ets2App.use(express.json({ limit: '50mb' }));

// --- DONNÉES ETS2 ---
global.ets2Data = null;

// --- CONFIGURATION ESCANOR ---
const PREFIX = 'v!'; 
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildVoiceStates,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

client.commands = new Collection();
let statusMessage = null;

// --- CONFIGURATION DES RÔLES (BITFIELD) ---
const ROLES_MAP = {
    1: "1285950633769439271",  // Potes
    2: "1285950633861447774",  // Famille
    4: "1285950633769439268",  // ETS2
    8: "1285950633861447776",  // VIP
    16: "1285950633769439270", // DEV
    32: "1285950633769439269",  // STREAM
    
    8192: "1461521349653565583" // Perrine
};

// --- FONCTION DE SYNCHRONISATION DES RÔLES ---
async function syncDiscordRoles(guildMember, userPerms) {
    if (!guildMember) return;
    for (const [bit, roleId] of Object.entries(ROLES_MAP)) {
        const hasPerm = (userPerms & parseInt(bit)) !== 0;
        const hasRole = guildMember.roles.cache.has(roleId);
        try {
            if (hasPerm && !hasRole) {
                await guildMember.roles.add(roleId);
                console.log(chalk.green(`[Escanor] + Rôle : ${roleId} -> ${guildMember.user.tag}`));
            } else if (!hasPerm && hasRole) {
                await guildMember.roles.remove(roleId);
                console.log(chalk.yellow(`[Escanor] - Rôle : ${roleId} -> ${guildMember.user.tag}`));
            }
        } catch (e) {
            console.error(chalk.red(`[Escanor] Erreur rôle (${roleId}): ${e.message}`));
        }
    }
}

// --- CHARGEMENT DES MODULES (Commandes & Événements) ---
console.log(chalk.blue('🔍 Escanor : Initialisation des modules...'));

const loadCommands = (dir) => {
  const files = fs.readdirSync(dir, { withFileTypes: true });
  for (const file of files) {
    const filePath = path.join(dir, file.name);
    
    if (file.isDirectory()) {
      // Si c'est un dossier, on relance la fonction dedans
      loadCommands(filePath);
    } else if (file.name.endsWith('.js')) {
      delete require.cache[require.resolve(filePath)];
      const command = require(filePath);
      
      if ('name' in command && 'execute' in command) {
        // --- LOGIQUE DE TRI PAR DOSSIER ---
        // On récupère le nom du dossier parent (ex: moderation, info, etc.)
        const parentDirName = path.basename(dir); 
        command.category = parentDirName; // On injecte la catégorie dans la commande
        
        client.commands.set(command.name, command);
        console.log(chalk.green(`✅ [${parentDirName.toUpperCase()}] Système chargé : ${command.name}`));
      }
    }
  }
};

loadCommands(path.join(__dirname, 'commands'));

const eventsPath = path.join(__dirname, 'events');
if (fs.existsSync(eventsPath)) {
  fs.readdirSync(eventsPath).forEach(file => {
    if (file.endsWith('.js')) {
      const event = require(`./events/${file}`);
      if (event.name && typeof event.execute === 'function') {
        client.on(event.name, (...args) => event.execute(...args, client));
        console.log(chalk.cyan(`📌 Liaison établie : ${event.name}`));
      }
    }
  });
}

// --- SYSTÈME STATUS LIVE ---
async function updateLiveStatus() {
    const url = 'https://vainerac.fr';
    const channel = await client.channels.fetch(salons.status).catch(() => null);
    if (!channel) return;

    let siteStatus = { label: '🔴 Hors ligne', type: 'erreur', emoji: emoji('attention'), latency: '---' };
    try {
        const start = Date.now();
        await axios.get(url, { timeout: 5000 });
        siteStatus = { label: '🟢 En ligne', type: 'succes', emoji: emoji('check'), latency: `${Date.now() - start}ms` };
    } catch (e) {
        siteStatus.latency = 'Échec';
        console.error(`[Escanor] ${url} injoignable : ${e.message}`);
    }

    const statusEmbed = creerEmbed(siteStatus.type)
        .setTitle(`${siteStatus.emoji} État de Vainerac.fr`)
        .addFields(
            { name: 'Statut', value: `\`${siteStatus.label}\``, inline: true },
            { name: 'Latence', value: `\`${siteStatus.latency}\``, inline: true },
            { name: 'Dernier passage', value: `<t:${Math.floor(Date.now() / 1000)}:T>`, inline: true }
        );

    if (!statusMessage) {
        const messages = await channel.messages.fetch({ limit: 10 });
        statusMessage = messages.find(m => m.author.id === client.user.id);
        if (statusMessage) await statusMessage.edit({ embeds: [statusEmbed] }).catch(() => null);
        else statusMessage = await channel.send({ embeds: [statusEmbed] }).catch(() => null);
    } else {
        await statusMessage.edit({ embeds: [statusEmbed] }).catch(() => { statusMessage = null; });
    }
}

// --- ROUTES EXPRESS (Web & API) ---
ets2App.post('/api/ets2/telemetry', (req, res) => {
    const { key, data } = req.body;
    if (key !== API_KEY) return res.status(403).json({ error: "Accès refusé" });

    // Mise à jour des données en mémoire
    global.ets2Data = {
        ...data,
        lastUpdate: Date.now()
    };
    res.json({ success: true });
});

ets2App.listen(ETS2_PORT, '0.0.0.0', () => {
    console.log(`🚛 Serveur Télémétrie ETS2 en écoute sur le port ${ETS2_PORT}`);
});

app.get('/', (req, res) => {
    res.send(`<body style="background:#0f172a;color:white;display:flex;justify-content:center;align-items:center;height:100vh;font-family:sans-serif;text-align:center;"><div><h1>Escanor | Vainerac.fr</h1><p>Système de sécurité et d'authentification actif.</p></div></body>`);
});

// --- ACTIVITÉS & PRÉSENCE ---
const activities = [
  { name: "Escanor est derrière le comptoir", type: ActivityType.Custom },
  { name: "La Taverne est ouverte", type: ActivityType.Custom },
  { name: "Vainerac.fr", type: ActivityType.Watching },
  { name: "Escanor | v!help", type: ActivityType.Playing }
];
let activityIndex = 0;

// --- INITIALISATION READY ---
client.once('clientReady', (c) => {
  console.log(chalk.bold.magenta(`\n[Escanor] Connecté. Bonjour Erwan.\n`));

  const emojisManquants = chargerEmojis(client);
  if (emojisManquants.length) {
    console.warn(chalk.yellow(`[Escanor] Emojis absents, secours Unicode : ${emojisManquants.join(', ')}`));
  }

  setInterval(() => {
    let currentActivity = activities[activityIndex];

    // Si on a des données ETS2 récentes (moins de 2 minutes)
    if (global.ets2Data && (Date.now() - global.ets2Data.lastUpdate) < 120000) {
        if (global.ets2Data.job && global.ets2Data.job.cargo) {
            currentActivity = { 
                name: `ETS2 | ${global.ets2Data.job.sourceCity} ➔ ${global.ets2Data.job.destinationCity}`, 
                type: ActivityType.Playing 
            };
        } else {
            currentActivity = { 
                name: `ETS2 | En balade`, 
                type: ActivityType.Playing 
            };
        }
    }

    client.user.setPresence({ activities: [currentActivity], status: 'online' });
    activityIndex = (activityIndex + 1) % activities.length;
  }, 5000);

  updateLiveStatus();
  setInterval(updateLiveStatus, 60000);

  // API de synchronisation pour le Panel Admin
  app.get('/api/sync', async (req, res) => {
      const { discord_id, perms, key } = req.query;
      if (!safeEqual(key, API_KEY)) return res.status(403).send("Accès refusé");
      try {
          const guild = await client.guilds.fetch(process.env.GUILD_ID);
          const member = await guild.members.fetch(discord_id).catch(() => null);
          if (!member) return res.status(404).send("Membre introuvable");
          await syncDiscordRoles(member, parseInt(perms));
          res.send("OK");
      } catch (e) { res.status(500).send("Erreur"); }
  });

  app.listen(PORT, '0.0.0.0', () => {
      console.log(chalk.cyan(`📊 API & Auth actives sur le port ${PORT}`));
  });

  // Déploiement Slash Commands
  const rest = new REST({ version: '10' }).setToken(process.env.BOT_TOKEN);
  const slashCommands = client.commands.map(cmd => ({
      name: cmd.name,
      description: cmd.description || 'Commande d\'Escanor',
      options: cmd.options || []
  }));

  (async () => {
    try {
      await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: slashCommands });
      console.log(chalk.green('✅ Protocoles Slash synchronisés.'));
    } catch (error) { console.error(chalk.red('❌ Erreur de déploiement Slash.')); }
  })();
});

// --- GESTION DES MESSAGES (PRÉFIXE) ---
client.on('messageCreate', async message => {
  if (message.author.bot || !message.content.startsWith(PREFIX)) return;
  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const commandName = args.shift().toLowerCase();

  if (commandName === 'shutdown' || commandName === 'off') {
    if (message.author.id !== "1282797720934813838") return;
    await message.reply(`${emoji('vainyendormi')} Je ferme la Taverne. À bientôt, Erwan.`);
    process.exit();
  }

  const command = client.commands.get(commandName);
  if (command) {
    try { await command.execute(message, args, client); } 
    catch (err) { await signalerErreur(message, err, `${PREFIX}${commandName}`); }
  }
});

// --- GESTION DES INTERACTIONS (SLASH) ---
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  const command = client.commands.get(interaction.commandName);
  if (command) {
    try { 
      await command.execute(interaction, [], client); 
    } catch (error) { 
      await signalerErreur(interaction, error, `/${interaction.commandName}`);
    }
  }
});

client.login(process.env.BOT_TOKEN);
