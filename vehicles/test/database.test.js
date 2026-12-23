const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createDatabase, postgresSchema, postgresSql } = require("../database");

test("PostgreSQL placeholders skip quoted question marks", () => {
  assert.equal(
    postgresSql(`SELECT ?, '?' AS literal, "?" AS identifier, ?`),
    `SELECT $1, '?' AS literal, "?" AS identifier, $2`
  );
});

test("PostgreSQL schema removes SQLite-only syntax and maps storage types", () => {
  const schema = postgresSchema(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE example (value REAL, contents BLOB, name TEXT COLLATE NOCASE);
  `);
  assert.doesNotMatch(schema, /PRAGMA|COLLATE NOCASE|\bREAL\b|\bBLOB\b/);
  assert.match(schema, /value DOUBLE PRECISION/);
  assert.match(schema, /contents BYTEA/);
});

test("DATABASE_URL selects PostgreSQL without requiring a live connection", async () => {
  const database = createDatabase({
    databaseUrl: "postgresql://example:placeholder@127.0.0.1:5432/vehicles?sslmode=require",
    databasePath: "unused.sqlite"
  });
  try {
    assert.equal(database.kind, "postgres");
  } finally {
    await database.close();
  }
});
