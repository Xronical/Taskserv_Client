#!/usr/bin/env node

/**
 * Server startup with data integrity checks
 * This script runs data integrity checks before starting the server
 */

const { spawn } = require('child_process');
const path = require('path');
const chalk = require('chalk');

// Path to scripts
const fixInvoiceClientRelationshipsPath = path.join(__dirname, '../src/scripts/fix-invoice-client-relationships.ts');
const fixDatabaseIntegrityPath = path.join(__dirname, '../src/scripts/fix-database-integrity.ts');

console.log(chalk.blue('🔍 Running data integrity checks before server startup...'));

// Run the data integrity scripts sequentially
const runScript = (scriptPath, description) => {
  return new Promise((resolve, reject) => {
    console.log(chalk.yellow(`\nRunning ${description}...`));
    
    const child = spawn('npx', ['ts-node', scriptPath], {
      stdio: 'inherit',
      shell: true
    });
    
    child.on('close', (code) => {
      if (code !== 0) {
        console.log(chalk.red(`❌ ${description} exited with code ${code}`));
        reject(new Error(`Script exited with code ${code}`));
      } else {
        console.log(chalk.green(`✅ ${description} completed successfully`));
        resolve();
      }
    });
  });
};

// Run data integrity checks and then start the server
async function startServer() {
  try {
    // Run invoice client relationship fix
    await runScript(fixInvoiceClientRelationshipsPath, 'Invoice-Client relationship fix');
    
    // Run database integrity fix
    await runScript(fixDatabaseIntegrityPath, 'Database integrity fix');
    
    console.log(chalk.green('\n✅ All data integrity checks completed successfully!'));
    
    // Start the actual server
    console.log(chalk.blue('\n🚀 Starting server...'));
    
    const server = spawn('node', ['dist/app.js'], {
      stdio: 'inherit',
      shell: true
    });
    
    server.on('close', (code) => {
      console.log(chalk.yellow(`\nServer exited with code ${code}`));
      process.exit(code);
    });
  } catch (error) {
    console.error(chalk.red('\n❌ Error during startup checks:'), error);
    console.log(chalk.yellow('\nStarting server anyway...'));
    
    // Start the server even if checks fail
    const server = spawn('node', ['dist/app.js'], {
      stdio: 'inherit',
      shell: true
    });
    
    server.on('close', (code) => {
      console.log(chalk.yellow(`\nServer exited with code ${code}`));
      process.exit(code);
    });
  }
}

startServer();
