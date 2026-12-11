export const sessionCookieName = 'smartexpanse.sid';

export const sessionCookieOptions = {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' &&
        process.env.ALLOW_INSECURE_LOCAL_COOKIE !== 'true',
};
