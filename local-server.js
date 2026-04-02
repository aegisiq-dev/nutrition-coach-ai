/**
 * AegisIQ Stock Ledger - Local Development Server
 * Serves frontend/ directory as static files
 */
const express = require('express');
const path = require('path');

const app = express();
const PORT = parseInt(process.argv.find((a, i, arr) => arr[i - 1] === '--port') || '8080', 10);

// Serve static files from frontend/
app.use(express.static(path.join(__dirname, 'frontend')));

// SPA fallback - serve index.html for unmatched routes
app.get('*', (req, res) => {
  const filePath = path.join(__dirname, 'frontend', req.path);
  res.sendFile(filePath, (err) => {
    if (err) {
      res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
    }
  });
});

app.listen(PORT, '::', () => {
  console.log(`AegisIQ dev server running on http://localhost:${PORT}`);
});
