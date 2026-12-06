import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';

// Minimal Cloudflare D1 stand-in over node:sqlite for unit/integration tests.
export function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  return {
    _db: db,
    prepare(sql) {
      const q = sql.replace(/\?(\d+)/g, ':p$1');
      let params = {};
      const stmt = {
        _sql: q,
        _params: () => params,
        bind(...args) {
          // D1 binds positionally: the number of values must match the highest ?N in the SQL.
          const highest = Math.max(0, ...[...q.matchAll(/:p(\d+)/g)].map(m => Number(m[1])));
          if (args.length !== highest) {
            throw new Error(`Wrong number of parameter bindings for SQL query: ${args.length} bound, ?${highest} is the highest placeholder.`);
          }
          params = {};
          args.forEach((v, i) => {
            if (q.includes(`:p${i + 1}`)) params[`p${i + 1}`] = v;
          });
          return stmt;
        },
        async first() {
          return db.prepare(q).get(params) ?? null;
        },
        async all() {
          return { results: db.prepare(q).all(params) };
        },
        async run() {
          const r = db.prepare(q).run(params);
          return { meta: { changes: Number(r.changes) } };
        },
      };
      return stmt;
    },
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const results = [];
        for (const stmt of statements) {
          const r = db.prepare(stmt._sql).run(stmt._params());
          results.push({ success: true, meta: { changes: Number(r.changes) } });
        }
        db.exec('COMMIT');
        return results;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
  };
}
