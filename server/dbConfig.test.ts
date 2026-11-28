import { describe, expect, it } from "vitest";
import { getMigrationsDatabaseUrl, getRuntimeDatabaseUrl } from "./dbConfig";

describe("database connection configuration", () => {
  it("uses DATABASE_URL for the runtime connection", () => {
    expect(getRuntimeDatabaseUrl({ DATABASE_URL: "postgres://runtime/db" })).toBe("postgres://runtime/db");
  });

  it("uses the dedicated migration URL when configured", () => {
    expect(getMigrationsDatabaseUrl({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://runtime/db",
      MIGRATIONS_DATABASE_URL: "postgres://migrator/db",
    })).toBe("postgres://migrator/db");
  });

  it("keeps local development compatible when no migration URL is set", () => {
    expect(getMigrationsDatabaseUrl({
      NODE_ENV: "development",
      DATABASE_URL: "postgres://local/db",
    })).toBe("postgres://local/db");
  });

  it("fails closed in production when the dedicated migration URL is missing", () => {
    expect(() => getMigrationsDatabaseUrl({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://runtime/db",
    })).toThrow("MIGRATIONS_DATABASE_URL est requis en production");
  });
});
