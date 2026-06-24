// utils/relance.js
// Détermine si une candidature doit être relancée, en fonction de la dernière
// action (envoi ou dernière relance) et du délai configuré par l'utilisateur.

const STATUTS_FINAUX = ['reponse_positive', 'reponse_negative'];

/**
 * Calcule le nombre de jours écoulés depuis la dernière action et si une
 * relance est due.
 * @param {object} app - ligne candidature (sent_date, last_relance_date, status)
 * @param {number} delayDays - délai en jours avant relance
 */
function getRelanceInfo(app, delayDays) {
  if (STATUTS_FINAUX.includes(app.status)) {
    return { joursEcoules: null, relanceDue: false };
  }

  const dateReference = app.last_relance_date || app.sent_date;
  const ref = new Date(dateReference);
  const now = new Date();
  const joursEcoules = Math.floor((now - ref) / (1000 * 60 * 60 * 24));

  return {
    joursEcoules,
    relanceDue: joursEcoules >= delayDays,
  };
}

module.exports = { getRelanceInfo, STATUTS_FINAUX };
