const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const JWT_SECRET = process.env.JWT_SECRET || 'chess-secret-123';
const DB_PATH = path.join(__dirname, 'chess-data.json');

// --- 1. Database Logic (Simplified) ---
function loadDb() {
    try { return JSON.parse(fs.readFileSync(DB_PATH, 'utf8')); }
    catch { return { users: [], nextUserId: 1 }; }
}
function saveDb(db) { fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2)); }

// --- 2. Middleware & Static Files ---
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- 3. Auth API ---
app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body;
    const db = loadDb();
    if (db.users.find(u => u.username === username)) return res.status(400).json({ error: 'User exists' });
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = { id: db.nextUserId++, username, password: hashedPassword, elo: 1200 };
    db.users.push(user);
    saveDb(db);
    
    const token = jwt.sign({ id: user.id, username }, JWT_SECRET);
    res.json({ token, user: { username, elo: 1200 } });
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const db = loadDb();
    const user = db.users.find(u => u.username === username);
    if (!user || !await bcrypt.compare(password, user.password)) return res.status(401).json({ error: 'Wrong creds' });
    
    const token = jwt.sign({ id: user.id, username }, JWT_SECRET);
    res.json({ token, user: { username, elo: user.elo } });
});

// --- 4. Socket.io Game Logic (Matchmaking) ---
let queue = [];

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('find_game', (data) => {
        // إضافة اللاعب للطابور
        queue.push(socket);
        console.log('Player in queue. Size:', queue.length);

        if (queue.length >= 2) {
            const p1 = queue.shift();
            const p2 = queue.shift();
            const gameId = `game_${Date.now()}`;

            p1.join(gameId);
            p2.join(gameId);

            p1.emit('game_start', { color: 'white', gameId, opponent: 'Opponent' });
            p2.emit('game_start', { color: 'black', gameId, opponent: 'Opponent' });
        }
    });

    socket.on('make_move', (data) => {
        // إرسال الحركة للطرف الآخر في نفس الغرفة
        socket.to(data.gameId).emit('move_made', data);
    });

    socket.on('disconnect', () => {
        queue = queue.filter(s => s.id !== socket.id);
    });
});

// --- 5. Start Server ---
const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server ready at http://localhost:${3000}`);
});