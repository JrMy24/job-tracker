// routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { db } = require('../db/database');
const { redirectIfAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/register', redirectIfAuth, (req, res) => {
  res.render('register', { error: null, values: {} });
});

router.get('/login', redirectIfAuth, (req, res) => {
  res.render('login', { error: null, values: {} });
});

router.post('/register', redirectIfAuth, [
  body('name').trim().notEmpty().withMessage('Le nom est requis.'),
  body('email').trim().isEmail().withMessage('Adresse email invalide.'),
  body('password').isLength({ min: 6 }).withMessage('Le mot de passe doit contenir au moins 6 caractères.'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render('register', { error: errors.array()[0].msg, values: req.body });
  }

  const { name, email, password } = req.body;

  const existing = await db.get('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing) {
    return res.render('register', {
      error: 'Un compte existe déjà avec cette adresse email.',
      values: req.body,
    });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = await db.run(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    [name, email.toLowerCase(), passwordHash]
  );

  req.session.userId = result.lastInsertId;
  req.session.userName = name;
  res.redirect('/dashboard');
});

router.post('/login', redirectIfAuth, [
  body('email').trim().isEmail().withMessage('Adresse email invalide.'),
  body('password').notEmpty().withMessage('Mot de passe requis.'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render('login', { error: errors.array()[0].msg, values: req.body });
  }

  const { email, password } = req.body;
  const user = await db.get('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.render('login', { error: 'Email ou mot de passe incorrect.', values: req.body });
  }

  req.session.userId = user.id;
  req.session.userName = user.name;
  res.redirect('/dashboard');
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

module.exports = router;
