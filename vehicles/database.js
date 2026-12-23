const fs = require("node:fs");
const path = require("node:path");
const { AsyncLocalStorage } = require("node:async_hooks");
const { DatabaseSync } = require("node:sqlite");
const { Pool } = require("pg");

function postgresSql(sql) {
  let parameter = 0;
  let quote = null;
  let result = "";
  for (let index = 0; index < sql.length; index += 1) {
    const character = sql[index];
    if (quote) {
      result += character;
      if (character === quote) {
        if (sql[index + 1] === quote) {
          result += sql[index + 1];
          index += 1;
        } else {
          quote = null;
        }
      }
    } else if (character === "'" || character === '"') {
      quote = character;
      result += character;
    } else if (character === "?") {
      parameter += 1;
      result += `$${parameter}`;
    } else {
      result += character;
    }
  }
  return result;
}

function postgresSchema(sql) {
  return sql
    .replace(/^\s*PRAGMA foreign_keys\s*=\s*ON;\s*/i, "")
    .replace(/\bBLOB\b/g, "BYTEA")
    .replace(/\bREAL\b/g, "DOUBLE PRECISION")
    .replace(/\s+COLLATE NOCASE\b/gi, "");
}

function createDatabase({ databaseUrl, databasePath }) {
  if (databaseUrl) {
    let parsedUrl;
    try {
      parsedUrl = new URL(databaseUrl);
    } catch {
      throw new Error("DATABASE_URL must be a valid PostgreSQL connection string.");
    }
    if (!["postgres:", "postgresql:"].includes(parsedUrl.protocol)) {
      throw new Error("DATABASE_URL must use the postgres:// or postgresql:// protocol.");
    }
    if (process.env.NODE_ENV === "production" && !["require", "verify-ca", "verify-full"].includes(parsedUrl.searchParams.get("sslmode"))) {
      throw new Error("DATABASE_URL must enable TLS in production by including sslmode=require.");
    }

    const pool = new Pool({
      connectionString: databaseUrl,
      max: 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000
    });
    const transactionClient = new AsyncLocalStorage();
    pool.on("error", () => {
      console.error("An idle PostgreSQL connection failed.");
    });
    const query = (sql, parameters) => {
      const client = transactionClient.getStore();
      return client ? client.query(sql, parameters) : pool.query(sql, parameters);
    };

    return {
      kind: "postgres",
      async transaction(callback) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const result = await transactionClient.run(client, callback);
          await client.query("COMMIT");
          return result;
        } catch (error) {
          try {
            await client.query("ROLLBACK");
          } catch {
            console.error("Could not roll back a failed PostgreSQL transaction.");
          }
          throw error;
        } finally {
          client.release();
        }
      },
      exec(sql) {
        return query(postgresSql(sql));
      },
      prepare(sql) {
        const statement = postgresSql(sql);
        return {
          async get(...parameters) {
            const result = await query(statement, parameters);
            return result.rows[0];
          },
          async all(...parameters) {
            const result = await query(statement, parameters);
            return result.rows;
          },
          async run(...parameters) {
            const result = await query(statement, parameters);
            return { changes: result.rowCount || 0 };
          }
        };
      },
      close() {
        return pool.end();
      }
    };
  }

  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const database = new DatabaseSync(databasePath);
  database.exec("PRAGMA foreign_keys = ON");
  return {
    kind: "sqlite",
    exec(sql) {
      return database.exec(sql);
    },
    prepare(sql) {
      return database.prepare(sql);
    },
    close() {
      return database.close();
    }
  };
}

module.exports = { createDatabase, postgresSchema, postgresSql };
