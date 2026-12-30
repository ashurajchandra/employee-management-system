const production = process.env.NODE_ENV === 'production';

function required(name, localDefault) {
  const value = process.env[name];
  if (value) return value;
  if (production) throw new Error(`${name} must be set in production`);
  return localDefault;
}

export const config = {
  production,
  port: Number(process.env.PORT) || 4000,
  databaseUrl: required('DATABASE_URL', ''),
  adminUsername: required('ADMIN_USERNAME', 'admin'),
  adminPassword: required('ADMIN_PASSWORD', 'admin123'),
  jwtSecret: required('JWT_SECRET', 'local-development-only'),
  seedDemoData: process.env.SEED_DEMO_DATA === 'true',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
