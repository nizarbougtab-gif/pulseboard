const LOCAL_DEFAULT_DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/pulseboard";

export function getRuntimeDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  return env.DATABASE_URL?.trim() || LOCAL_DEFAULT_DATABASE_URL;
}

export function getMigrationsDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const migrationsDatabaseUrl = env.MIGRATIONS_DATABASE_URL?.trim();
  if (migrationsDatabaseUrl) return migrationsDatabaseUrl;

  if (env.NODE_ENV === "production") {
    throw new Error("MIGRATIONS_DATABASE_URL est requis en production pour séparer les droits de migration");
  }

  return getRuntimeDatabaseUrl(env);
}
