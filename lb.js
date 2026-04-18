const http = require('http');

let servers = [
    { url: 'http://localhost:3001', host: 'localhost', port: 3001, healthy: true, activeConnections: 0 },
    { url: 'http://localhost:3002', host: 'localhost', port: 3002, healthy: true, activeConnections: 0 },
    { url: 'http://localhost:3003', host: 'localhost', port: 3003, healthy: true, activeConnections: 0 }
];

// 1. Health Check Loop (every 5 seconds)
setInterval(() => {
    servers.forEach(server => {
        const req = http.get(`${server.url}/health`, (res) => {
            if (res.statusCode === 200) {
                if (!server.healthy) console.log(`[HEALTH] ${server.port} is BACK ONLINE!`);
                server.healthy = true;
            } else {
                server.healthy = false;
            }
        });

        req.on('error', () => {
            if (server.healthy) console.log(`[HEALTH] ${server.port} is DEAD. Removing from rotation.`);
            server.healthy = false;
        });
    });
}, 5000);

// 2. The "Smart" Routing Algorithm (Least Connections)
function getBestServer() {
    // Only look at servers that are currently healthy
    const healthyServers = servers.filter(s => s.healthy);
    
    if (healthyServers.length === 0) return null;

    // Sort by active connections (lowest first) and pick the top one
    healthyServers.sort((a, b) => a.activeConnections - b.activeConnections);
    return healthyServers[0];
}

// 3. The Proxy Server
const lb = http.createServer((clientReq, clientRes) => {
    const target = getBestServer();

    if (!target) {
        clientRes.writeHead(503);
        return clientRes.end('Service Unavailable: All backends are down.');
    }

    // Intuition Check: Increment connections BEFORE we start the work
    target.activeConnections++;
    console.log(`[LB] Routing to ${target.port} | Active Connections: ${target.activeConnections}`);

    const proxyReq = http.request(
        {
            host: target.host,
            port: target.port,
            path: clientReq.url,
            method: clientReq.method,
            headers: clientReq.headers,
        },
        (backendRes) => {
            clientRes.writeHead(backendRes.statusCode, backendRes.headers);
            backendRes.pipe(clientRes);

            // Intuition Check: Decrement connections when the work is DONE
            backendRes.on('end', () => {
                target.activeConnections--;
            });
        }
    );

    proxyReq.on('error', (err) => {
        target.activeConnections--; // Free up the connection even if it failed
        clientRes.writeHead(502);
        clientRes.end('Bad Gateway');
    });

    clientReq.pipe(proxyReq);
});

lb.listen(8080, () => {
    console.log('Smart Load Balancer running on port 8080');
});