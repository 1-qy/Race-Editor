/**
 * 赛程流程编辑器 - 协作服务器
 * 启动： node server.js
 * 然后打开 http://localhost:3000
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = 3000;
const HTML_FILE = path.join(__dirname, 'race-editor.html');

// ====== Room Management ======
const rooms = new Map();
const roomClients = new Map(); // room -> Set<ws>

function getRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, { nodes: [], conns: [] });
    roomClients.set(roomId, new Set());
  }
  return rooms.get(roomId);
}

function getClients(roomId) {
  if (!roomClients.has(roomId)) roomClients.set(roomId, new Set());
  return roomClients.get(roomId);
}

function broadcast(roomId, message, exclude = null) {
  const clients = getClients(roomId);
  const data = JSON.stringify(message);
  clients.forEach(client => {
    if (client !== exclude && client.readyState === 1) {
      client.send(data);
    }
  });
}

// ====== HTTP Server ======
const server = http.createServer((req, res) => {
  // Read the HTML file
  fs.readFile(HTML_FILE, 'utf8', (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Server error');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(content);
  });
});

// ====== WebSocket Server ======
const wss = new WebSocketServer({ server });

// ====== Keepalive ======
const KEEPALIVE_INTERVAL = 25000; // 25 seconds
setInterval(() => {
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.ping();
    }
  });
}, KEEPALIVE_INTERVAL);

wss.on('connection', (ws, req) => {
  let currentRoom = null;
  let currentMode = 'view';

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);

      // === Join Room ===
      if (msg.type === 'join') {
        currentRoom = msg.room;
        currentMode = msg.mode || 'view';

        const room = getRoom(currentRoom);
        const clients = getClients(currentRoom);
        clients.add(ws);

        // Send current state to the new joiner
        ws.send(JSON.stringify({
          type: 'state',
          data: room,
          mode: currentMode,
        }));

        // Notify others
        broadcast(currentRoom, {
          type: 'user-joined',
          userCount: clients.size,
        }, ws);

        console.log(`[join] Room: ${currentRoom}, Mode: ${currentMode}, Users: ${clients.size}`);
        return;
      }

      // === Full State Sync (when user loads a saved process) ===
      if (msg.type === 'full-sync' && currentRoom) {
        const room = getRoom(currentRoom);
        room.nodes = msg.data.nodes || [];
        room.conns = msg.data.conns || [];
        broadcast(currentRoom, {
          type: 'full-sync',
          data: { nodes: room.nodes, conns: room.conns },
        }, ws);
        return;
      }

      // === Patch (incremental updates from this user) ===
      if (msg.type === 'patch' && currentRoom) {
        const room = getRoom(currentRoom);
        const patch = msg.patch;

        // Apply patch to server state
        switch (patch.action) {
          case 'add-node': {
            room.nodes.push(patch.node);
            break;
          }
          case 'remove-node': {
            room.nodes = room.nodes.filter(n => n.id !== patch.nodeId);
            room.conns = room.conns.filter(c => c.source !== patch.nodeId && c.target !== patch.nodeId);
            break;
          }
          case 'move-node': {
            const n = room.nodes.find(n => n.id === patch.nodeId);
            if (n) { n.x = patch.x; n.y = patch.y; }
            break;
          }
          case 'update-node': {
            const n = room.nodes.find(n => n.id === patch.nodeId);
            if (n) Object.assign(n, patch.props);
            break;
          }
          case 'add-conn': {
            room.conns.push(patch.conn);
            break;
          }
          case 'remove-conn': {
            room.conns = room.conns.filter(c => c.id !== patch.connId);
            break;
          }
          case 'update-conn': {
            const c = room.conns.find(c => c.id === patch.connId);
            if (c) c.label = patch.label;
            break;
          }
        }

        // Broadcast to others
        broadcast(currentRoom, { type: 'patch', patch }, ws);
        return;
      }

    } catch (e) {
      console.error('WS error:', e);
    }
  });

  ws.on('close', () => {
    if (currentRoom) {
      const clients = getClients(currentRoom);
      clients.delete(ws);
      broadcast(currentRoom, {
        type: 'user-left',
        userCount: clients.size,
      });
      console.log(`[leave] Room: ${currentRoom}, Users: ${clients.size}`);
    }
  });
});

// ====== Start ======
server.listen(PORT, () => {
  console.log(`\n  🧁 赛程编辑器 - 协作服务器`);
  console.log(`  ─────────────────────────`);
  console.log(`  本地访问: http://localhost:${PORT}`);
  console.log(`  共享链接: http://你的IP:${PORT}/?room=xxx&mode=edit`);
  console.log(`  按 Ctrl+C 停止\n`);
});
