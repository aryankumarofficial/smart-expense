export function requireAuth(req, res, next) {
    const userId = req.session?.userId;
    if (!userId) return res.status(401).json({ error: 'Sign in required' });
    req.user = { id: userId };
    return next();
}