const express = require('express');
const path = require('path');

const app = express();
const port = process.argv.includes('--port') 
  ? process.argv[process.argv.indexOf('--port') + 1] 
  : 8080;

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'frontend')));

// Fallback to index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
