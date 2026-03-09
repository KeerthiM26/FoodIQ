import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { executeSingleQuery, testConnection } from '@/config/database';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIGRATION_FILE = path.join(__dirname, '../../../mysql_schema_clean.sql');

async function runMigration() {
  try {
    console.log('🔄 Starting database migration...');

    await testConnection();

    if (!fs.existsSync(MIGRATION_FILE)) {
      throw new Error(`Migration file not found: ${MIGRATION_FILE}`);
    }

    const migrationSQL = fs.readFileSync(MIGRATION_FILE, 'utf8');
    console.log('📄 Migration file loaded successfully');

    // Split the SQL file by CREATE TABLE statements and execute them individually
    const createTableStatements = migrationSQL.split(/CREATE TABLE /g).filter((stmt: string) => stmt.trim().length > 0);

    console.log(`⚡ Executing ${createTableStatements.length} CREATE TABLE statements...`);

    for (let i = 0; i < createTableStatements.length; i++) {
      const statement = 'CREATE TABLE ' + createTableStatements[i].trim();
      console.log(`📋 Executing table ${i + 1}/${createTableStatements.length}...`);

      try {
        await executeSingleQuery(statement);
        console.log(`✅ Table ${i + 1} created successfully`);
      } catch (error) {
        console.error(`❌ Failed to create table ${i + 1}:`, error);
        console.error('SQL Statement:', statement);
        throw error;
      }
    }

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
