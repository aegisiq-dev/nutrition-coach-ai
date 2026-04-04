const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const sourceDir = path.join(projectRoot, 'frontend');
const outputDir = path.join(projectRoot, 'dist');

if (!fs.existsSync(sourceDir)) {
  throw new Error(`Frontend directory not found: ${sourceDir}`);
}

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });
fs.cpSync(sourceDir, outputDir, { recursive: true });

console.log(`Static frontend copied from ${sourceDir} to ${outputDir}`);