import fs from 'fs';
import path from 'path';

const schemaPath = path.resolve('prisma/schema.prisma');
let schema = fs.readFileSync(schemaPath, 'utf8');

const target = process.argv[2];

const postgresDatasource = `datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}`;

const sqliteDatasource = `datasource db {
  provider = "sqlite"
  url      = "file:dev.sqlite"
}`;

if (target === 'postgres') {
  schema = schema.replace(/datasource\s+db\s*{[\s\S]*?}/, postgresDatasource);
  fs.writeFileSync(schemaPath, schema);
  console.log("🚀 Prisma datasource switched to Supabase PostgreSQL.");
} else if (target === 'sqlite') {
  schema = schema.replace(/datasource\s+db\s*{[\s\S]*?}/, sqliteDatasource);
  fs.writeFileSync(schemaPath, schema);
  console.log("💾 Prisma datasource switched to SQLite for local development.");
} else {
  console.error("Usage: node scripts/switch-db.js [postgres|sqlite]");
  process.exit(1);
}
