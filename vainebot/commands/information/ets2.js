const { creerEmbed, repondre } = require('../../utils/embeds');
const { emoji } = require('../../utils/emojis');

module.exports = {
  name: 'ets2',
  description: 'Affiche le statut en direct de la session d\'Erwan sur Euro Truck Simulator 2',
  async execute(interactionOrMessage) {
    // On vérifie si les données existent et si elles sont récentes (moins de 2 minutes)
    if (!global.ets2Data || (Date.now() - global.ets2Data.lastUpdate) > 120000) {
      return repondre(interactionOrMessage, creerEmbed('annonce')
        .setDescription(`${emoji('vainyendormi')} Le camion d'Erwan est garé devant la Taverne.\nIl ne joue pas, ou la télémétrie est éteinte.`));
    }

    const data = global.ets2Data;

    // Création de l'Embed
    const embed = creerEmbed('annonce')
      .setTitle('🚚 En direct d\'Euro Truck Simulator 2')
      .setThumbnail('https://upload.wikimedia.org/wikipedia/commons/4/4b/Euro_Truck_Simulator_2_logo.png');

    // Informations du Camion
    let truckInfo = `**Modèle :** ${data.truck.brand} ${data.truck.model}\n`;
    truckInfo += `**Vitesse :** ${data.truck.speed} km/h (Limite: ${data.truck.speedLimit > 0 ? data.truck.speedLimit : '--'} km/h)\n`;
    truckInfo += `**Carburant :** ${data.truck.fuel}%\n`;
    truckInfo += `**Dégâts Camion :** ${data.truck.damage}%`;
    
    if (data.trailer) {
      truckInfo += `\n**Dégâts Remorque :** ${data.trailer.damage}%`;
    }

    embed.addFields({ name: '🚛 Véhicule', value: truckInfo, inline: false });

    // Informations du Trajet (si en mission)
    if (data.job) {
      const jobInfo = `**Mission :** ${data.job.cargo}\n` +
                      `**Trajet :** ${data.job.sourceCity} ➔ ${data.job.destinationCity}\n` +
                      `**Distance :** ${data.navigation.distance} km restants\n` +
                      `**Temps estimé :** ${data.navigation.timeText}\n` +
                      `**Revenus :** ${new Intl.NumberFormat('fr-FR').format(data.job.income)} €`;
      embed.addFields({ name: '📦 Livraison en cours', value: jobInfo, inline: false });
    } else {
      embed.addFields({ name: '📦 Livraison', value: 'En balade libre', inline: false });
    }

    embed.setTimestamp(new Date(data.lastUpdate));

    await repondre(interactionOrMessage, embed);
  }
};
