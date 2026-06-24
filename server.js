// server.js
const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const path = require('path');
const { initDb, pool } = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.set('trust proxy', 1);
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    store: new pgSession({
      pool,
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET || 'job-tracker-secret-local-dev',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 jours
      secure: process.env.NODE_ENV === 'production',
    },
  })
);

initDb().then(() => {
  const authRoutes = require('./routes/auth');
  const pageRoutes = require('./routes/pages');
  const apiRoutes = require('./routes/api');
  const exportRoutes = require('./routes/export');

  app.use('/', authRoutes);
  app.use('/', pageRoutes);
  app.use('/api', apiRoutes);
  app.use('/export', exportRoutes);

  app.use((req, res) => {
    res.status(404).send('Page introuvable.');
  });

  app.listen(PORT, () => {
    console.log(`\n  Job Tracker lancé : http://localhost:${PORT}\n`);
  });
}).catch(err => {
  console.error('Erreur initialisation base de données :', err);
  process.exit(1);
});
