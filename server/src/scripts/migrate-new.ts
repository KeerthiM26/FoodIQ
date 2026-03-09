import fs from 'fs';
import path from 'path';
import { executeSingleQuery } from '@/config/database';
import { testConnection } from '@/config/database';

const MIGRATION_FILE = path.join(__dirname, '../../mysql_schema.sql');

async function runMigration() {
  try {
    console.log('🔄 Starting database migration...');

    // Test connection
    await testConnection();

    // Read migration file
    if (!fs.existsSync(MIGRATION_FILE)) {
      throw new Error(`Migration file not found: ${MIGRATION_FILE}`);
    }

    const migrationSQL = fs.readFileSync(MIGRATION_FILE, 'utf8');
    console.log('📄 Migration file loaded successfully');

    // Split SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`📋 Found ${statements.length} SQL statements to execute`);

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          console.log(`⚡ Executing statement ${i + 1}/${statements.length}...`);
          await executeSingleQuery(statement);
        } catch (error: any) {
          // Ignore "table already exists" errors
          if (error.code === 'ER_TABLE_EXISTS_ERROR') {
            console.log(`⚠️  Table already exists, skipping...`);
            continue;
          }
          throw error;
        }
      }
    }

    console.log('✅ Database migration completed successfully!');
    console.log('🎉 FoodIQ database is ready to use.');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  runMigration();
}

export default runMigration;