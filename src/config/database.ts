import { neon } from '@neondatabase/serverless';

/**
 * Database configuration
 */
export const getDatabaseUrl = (): string => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not set');
  }
  return url;
};

/**
 * Get database connection
 */
export const getDb = () => {
  return neon(getDatabaseUrl());
};
