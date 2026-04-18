const express = require('express');

// We will spin up 3 servers on different ports
const ports = [3001, 3002, 3003];

ports.forEach(port => {
    const app = express();

    // 1. The Health Check Endpoint
    app.get('/health', (req, res) => {
        res.status(200).send('OK');
    });

    // 2. A "normal" endpoint with realistic real-world latency
    app.get('/', (req, res) => {
        // Simulating a quick 100ms processing time
        setTimeout(() => {
            console.log(`[Server ${port}] Handled request`);
            res.send(`Hello from Server on port ${port}!`);
        }, 100); 
    });

    // 3. A slow endpoint (simulating a heavy DB query)
    app.get('/slow', (req, res) => {
        console.log(`[Server ${port}] Started SLOW request...`);
        setTimeout(() => {
            console.log(`[Server ${port}] Finished SLOW request`);
            res.send(`Heavy lifting done by Server on port ${port}`);
        }, 5000); // 5-second delay
    });

    app.listen(port, () => {
        console.log(`Backend Server running on http://localhost:${port}`);
    });
});