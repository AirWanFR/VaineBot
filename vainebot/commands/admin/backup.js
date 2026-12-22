const { AttachmentBuilder } = require('discord.js');
const { creerEmbed, erreur, repondre } = require('../../utils/embeds');
const { emoji } = require('../../utils/emojis');
const { signalerErreur } = require('../../utils/logger');
const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'backup',
  description: 'Génère une archive sécurisée du code source (Admin uniquement)',
  async execute(ctx, args, client) {
    // Sécurité : Uniquement toi
    if (ctx.user?.id !== "1282797720934813838" && ctx.author?.id !== "1282797720934813838") {
      return repondre(ctx, erreur('Seul Erwan peut lancer une sauvegarde.'), { prive: true });
    }

    await repondre(ctx, creerEmbed('annonce').setDescription(`${emoji('maintenance')} Je prépare la sauvegarde…`));

    try {
      const zip = new AdmZip();
      const backupName = `backup-${Date.now()}.zip`;
      const rootDir = path.resolve(__dirname, '../');

      // Ajoute les fichiers importants mais ignore les dossiers lourds
      const files = fs.readdirSync(rootDir);
      files.forEach(file => {
        const filePath = path.join(rootDir, file);
        const stats = fs.statSync(filePath);

        if (stats.isDirectory()) {
          // On ignore node_modules et .git
          if (file !== 'node_modules' && file !== '.git') {
            zip.addLocalFolder(filePath, file);
          }
        } else {
          zip.addLocalFile(filePath);
        }
      });

      const buffer = zip.toBuffer();
      const attachment = new AttachmentBuilder(buffer, { name: backupName });

      const successEmbed = creerEmbed('succes')
        .setTitle(`${emoji('check')} Sauvegarde terminée`)
        .setDescription('L\'archive est rangée à la cave.')
        .addFields({ name: 'Fichier', value: `\`${backupName}\`` });

      await ctx.channel.send({ embeds: [successEmbed], files: [attachment] });

    } catch (error) {
      await signalerErreur(ctx, error, 'commande backup');
    }
  }
};
