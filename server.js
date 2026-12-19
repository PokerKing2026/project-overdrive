
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, 'public')));
io.on('connection', socket => {
  socket.emit('welcome', {id: socket.id, players: io.engine.clientsCount});
  socket.on('player-state', state => {
    socket.broadcast.emit('player-state', {id: socket.id, ...state});
  });
  socket.on('disconnect', () => socket.broadcast.emit('player-left', socket.id));
});
const port = process.env.PORT || 3000;
server.listen(port, '0.0.0.0', () => console.log(`OVERDRIVE server listening on ${port}`));
