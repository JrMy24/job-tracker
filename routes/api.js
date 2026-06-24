// routes/api.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const { db } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const STATUTS_VALIDES = ['envoye', 'relance', 'reponse_positive', 'reponse_negative', 'sans_reponse'];

router.get('/applications', async (req, res) => {
  const apps = await db.all(
    'SELECT * FROM applications WHERE user_id = $1 ORDER BY sent_date DESC',
    [req.session.userId]
  );
  res.json(apps);
});

router.post('/applications', [
  body('company').trim().notEmpty().withMessage("Le nom de l'entreprise est requis."),
  body('position').trim().notEmpty().withMessage('Le poste est requis.'),
  body('sent_date').isISO8601().withMessage("Date d'envoi invalide."),
  body('status').isIn(STATUTS_VALIDES).withMessage('Statut invalide.'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg });

  const { company, position, contact_name, contact_email, sent_date, status, notes } = req.body;

  const result = await db.run(
    `INSERT INTO applications (user_id, company, position, contact_name, contact_email, sent_date, status, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [req.session.userId, company, position, contact_name || null, contact_email || null, sent_date, status, notes || null]
  );

  const created = await db.get('SELECT * FROM applications WHERE id = $1', [result.lastInsertId]);
  res.status(201).json(created);
});

async function findOwnedApplication(req, res, next) {
  const app = await db.get(
    'SELECT * FROM applications WHERE id = $1 AND user_id = $2',
    [req.params.id, req.session.userId]
  );
  if (!app) return res.status(404).json({ error: 'Candidature introuvable.' });
  req.application = app;
  next();
}

router.put('/applications/:id', findOwnedApplication, [
  body('company').trim().notEmpty().withMessage("Le nom de l'entreprise est requis."),
  body('position').trim().notEmpty().withMessage('Le poste est requis.'),
  body('sent_date').isISO8601().withMessage("Date d'envoi invalide."),
  body('status').isIn(STATUTS_VALIDES).withMessage('Statut invalide.'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg });

  const { company, position, contact_name, contact_email, sent_date, status, notes } = req.body;

  let lastRelanceDate = req.application.last_relance_date;
  if (status === 'relance' && req.application.status !== 'relance') {
    lastRelanceDate = new Date().toISOString().slice(0, 10);
  }

  await db.run(
    `UPDATE applications SET company=$1, position=$2, contact_name=$3, contact_email=$4,
     sent_date=$5, status=$6, notes=$7, last_relance_date=$8, updated_at=NOW()
     WHERE id=$9`,
    [company, position, contact_name || null, contact_email || null, sent_date, status, notes || null, lastRelanceDate, req.params.id]
  );

  const updated = await db.get('SELECT * FROM applications WHERE id = $1', [req.params.id]);
  res.json(updated);
});

router.post('/applications/:id/relancer', findOwnedApplication, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  await db.run(
    `UPDATE applications SET status='relance', last_relance_date=$1, updated_at=NOW() WHERE id=$2`,
    [today, req.params.id]
  );
  const updated = await db.get('SELECT * FROM applications WHERE id = $1', [req.params.id]);
  res.json(updated);
});

router.delete('/applications/:id', findOwnedApplication, async (req, res) => {
  await db.run('DELETE FROM applications WHERE id = $1', [req.params.id]);
  res.json({ success: true });
});

router.put('/settings/relance-delay', [
  body('relance_delay_days').isInt({ min: 1, max: 90 }).withMessage('Le délai doit être entre 1 et 90 jours.'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg });

  await db.run('UPDATE users SET relance_delay_days = $1 WHERE id = $2',
    [req.body.relance_delay_days, req.session.userId]
  );
  res.json({ success: true });
});

module.exports = router;
