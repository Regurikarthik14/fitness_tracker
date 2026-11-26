import { verifyToken } from '../utils/security.js';
import * as userRepo from '../repositories/userRepo.js';
import * as adminRepo from '../repositories/adminRepo.js';
import { unauthorized, forbidden } from '../utils/errors.js';

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function requireAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next(unauthorized('Please sign in to continue.'));

  const payload = verifyToken(token);
  if (payload.role === 'admin') {
    const admin = adminRepo.findAdminById(Number(payload.sub));
    if (!admin) return next(unauthorized('Administrator account no longer exists.'));
    req.principal = { id: admin.admin_id, role: 'admin', name: admin.name, email: admin.email };
    return next();
  }

  const user = userRepo.findById(Number(payload.sub));
  if (!user) return next(unauthorized('Your account no longer exists.'));
  if (user.account_status !== 'Active') {
    return next(forbidden('Your account has been deactivated. Please contact an administrator.'));
  }
  req.principal = { id: user.user_id, role: 'user', name: user.name, email: user.email };
  return next();
}

export function requireUser(req, res, next) {
  requireAuth(req, res, (error) => {
    if (error) return next(error);
    if (req.principal.role !== 'user') return next(forbidden('This area is for participants only.'));
    return next();
  });
}

export function requireAdmin(req, res, next) {
  requireAuth(req, res, (error) => {
    if (error) return next(error);
    if (req.principal.role !== 'admin') {
      return next(forbidden('Administrator access is required for this resource.'));
    }
    return next();
  });
}
