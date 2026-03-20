const http = require('http');
const fs = require('fs');
const path = require('path');

let serverData = null;

const PORT = 8081;
const DATA_FILE = path.join(__dirname, 'data.json');

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
    // ── API LOGIC ──
    if (req.url === '/api/data') {
        if (req.method === 'GET') {
            if (serverData !== null) {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(serverData);
            } else {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'No data file found yet', code: 'NOT_FOUND' }));
            }
            return;
        }

        if (req.method === 'POST') {
            let body = '';
            req.on('data', chunk => {
                body += chunk.toString();
            });
            req.on('end', () => {
                serverData = body;
                fs.writeFile(DATA_FILE, body, 'utf8', err => {
                    if (err) {
                        res.writeHead(500);
                        res.end('Error writing data');
                        return;
                    }
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ success: true }));
                });
            });
            return;
        }
    }

    // ── STATIC FILE SERVER ──
    let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url);
    const extname = path.extname(filePath);
    let contentType = MIME_TYPES[extname] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404);
                res.end('File Not Found');
            } else {
                res.writeHead(500);
                res.end(`Server Error: ${err.code}`);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

// ── INITIALIZE DATA ──
try {
    if (fs.existsSync(DATA_FILE)) {
        serverData = fs.readFileSync(DATA_FILE, 'utf8');
        console.log(`Loaded existing data from ${DATA_FILE}`);
    }
} catch (err) {
    console.error(`Error loading data from ${DATA_FILE}:`, err);
}

server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 Ultimate Habit Tracker Server running at: http://localhost:${PORT}/`);
    console.log(`🌐 On your network, access it at: http://192.168.1.4:${PORT}/`);
    console.log(`📁 Data will be saved to: ${DATA_FILE}`);
    console.log(`⏱️ The client will auto-save to this file every 5 minutes.\n`);
});
