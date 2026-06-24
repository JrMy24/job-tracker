// routes/pages.js
const express = require('express');
const { db } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { getRelanceInfo } = require('../utils/relance');

const router = express.Router();

router.get('/', (req, res) => {
  if (req.session && req.session.userId) return res.redirect('/dashboard');
  res.redirect('/login');
});

router.get('/dashboard', requireAuth, async (req, res) => {
  const user = await db.get('SELECT * FROM users WHERE id = $1', [req.session.userId]);
  const apps = await db.all(
    'SELECT * FROM applications WHERE user_id = $1 ORDER BY sent_date DESC',
    [req.session.userId]
  );

  const appsWithRelance = apps.map((app) => ({
    ...app,
    relance: getRelanceInfo(app, user.relance_delay_days),
  }));

  const total = apps.length;
  const counts = {
    envoye: apps.filter((a) => a.status === 'envoye').length,
    relance: apps.filter((a) => a.status === 'relance').length,
    reponse_positive: apps.filter((a) => a.status === 'reponse_positive').length,
    reponse_negative: apps.filter((a) => a.status === 'reponse_negative').length,
    sans_reponse: apps.filter((a) => a.status === 'sans_reponse').length,
  };
  const repondues = counts.reponse_positive + counts.reponse_negative;
  const tauxReponse = total > 0 ? Math.round((repondues / total) * 100) : 0;
  const tauxPositif = total > 0 ? Math.round((counts.reponse_positive / total) * 100) : 0;
  const aRelancer = appsWithRelance.filter((a) => a.relance.relanceDue).length;

  res.render('dashboard', {
    userName: req.session.userName,
    relanceDelay: user.relance_delay_days,
    apps: appsWithRelance,
    stats: { total, counts, tauxReponse, tauxPositif, aRelancer },
  });
});

module.exports = router;
