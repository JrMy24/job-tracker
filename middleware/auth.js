// middleware/auth.js
// Vérifie qu'un utilisateur est connecté avant d'accéder à une route protégée.

function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ error: 'Non authentifié. Veuillez vous reconnecter.' });
    }
    return res.redirect('/login');
  }
  next();
}

// Redirige vers le dashboard si déjà connecté (utile pour /login et /register)
function redirectIfAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  next();
}

module.exports = { requireAuth, redirectIfAuth };
