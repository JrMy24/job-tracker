// routes/export.js
const express = require('express');
const PDFDocument = require('pdfkit');
const { db } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { getRelanceInfo } = require('../utils/relance');

const router = express.Router();
router.use(requireAuth);

const LABELS_STATUT = {
  envoye: 'Envoyé',
  relance: 'Relancé',
  reponse_positive: 'Réponse positive',
  reponse_negative: 'Réponse négative',
  sans_reponse: 'Sans réponse',
};

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

router.get('/csv', async (req, res) => {
  const apps = await db.all(
    'SELECT * FROM applications WHERE user_id = $1 ORDER BY sent_date DESC',
    [req.session.userId]
  );

  const header = ['Entreprise','Poste','Contact','Email contact',"Date d'envoi",'Statut','Dernière relance','Notes'].join(';');
  const rows = apps.map((a) =>
    [a.company, a.position, a.contact_name, a.contact_email, a.sent_date,
     LABELS_STATUT[a.status] || a.status, a.last_relance_date, a.notes].map(csvEscape).join(';')
  );

  const csvContent = '\uFEFF' + [header, ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="candidatures.csv"');
  res.send(csvContent);
});

router.get('/pdf', async (req, res) => {
  const user = await db.get('SELECT * FROM users WHERE id = $1', [req.session.userId]);
  const apps = await db.all(
    'SELECT * FROM applications WHERE user_id = $1 ORDER BY sent_date DESC',
    [req.session.userId]
  );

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

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="candidatures.pdf"');
  doc.pipe(res);

  doc.fontSize(20).fillColor('#1a1a2e').text('Suivi de candidatures', { align: 'left' });
  doc.fontSize(10).fillColor('#555').text(`Généré le ${new Date().toLocaleDateString('fr-FR')} — ${user.name}`);
  doc.moveDown(1);

  doc.fontSize(14).fillColor('#1a1a2e').text('Récapitulatif');
  doc.moveDown(0.3);
  doc.fontSize(11).fillColor('#222')
    .text(`Total candidatures : ${total}`)
    .text(`Envoyées : ${counts.envoye}`)
    .text(`Relancées : ${counts.relance}`)
    .text(`Réponses positives : ${counts.reponse_positive}`)
    .text(`Réponses négatives : ${counts.reponse_negative}`)
    .text(`Sans réponse : ${counts.sans_reponse}`)
    .text(`Taux de réponse global : ${tauxReponse}%`);
  doc.moveDown(1);

  doc.fontSize(14).fillColor('#1a1a2e').text('Détail des candidatures');
  doc.moveDown(0.5);

  const colX = { entreprise: 40, poste: 170, date: 320, statut: 400 };
  const top = doc.y;
  doc.fontSize(9).fillColor('#000');
  doc.text('Entreprise', colX.entreprise, top, { width: 125 });
  doc.text('Poste', colX.poste, top, { width: 145 });
  doc.text('Date envoi', colX.date, top, { width: 75 });
  doc.text('Statut', colX.statut, top, { width: 120 });
  doc.moveDown(0.3);
  doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor('#ccc').stroke();
  doc.moveDown(0.3);

  apps.forEach((a) => {
    if (doc.y > 750) doc.addPage();
    const rowTop = doc.y;
    doc.fontSize(9).fillColor('#222');
    doc.text(a.company, colX.entreprise, rowTop, { width: 125 });
    doc.text(a.position, colX.poste, rowTop, { width: 145 });
    doc.text(String(a.sent_date).slice(0, 10), colX.date, rowTop, { width: 75 });
    doc.text(LABELS_STATUT[a.status] || a.status, colX.statut, rowTop, { width: 120 });
    doc.moveDown(0.5);
  });

  doc.end();
});

module.exports = router;
