const http = require('http');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ message: 'Test server is working!' }));
});

server.listen(5000, () => {
  console.log('Test server running on port 5000');
});
