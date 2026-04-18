const totalRequests = 30;
let completed = 0;

console.log(`Firing ${totalRequests} concurrent requests (Mixed Fast & Slow)...`);
console.log(`--------------------------------------------------------------\n`);

for (let i = 0; i < totalRequests; i++) {
    // Randomly decide if this request should be slow (roughly 20% chance)
    const isSlow = Math.random() < 0.2; 
    const path = isSlow ? '/slow' : '/';
    const url = `http://localhost:8080${path}`;

    // Pad the request number with zeros so the logs align perfectly
    const reqNum = String(i + 1).padStart(2, '0');
    const type = isSlow ? '[SLOW]' : '[FAST]';

    fetch(url)
        .then(response => response.text())
        .then(data => {
            completed++;
            
            // data contains the string sent by the backend (e.g., "Hello from Server on port 3001!")
            // We use standard terminal colors to make the Slow requests pop out
            if (isSlow) {
                console.log(`\x1b[31mRequest ${reqNum} ${type} -> ${data}\x1b[0m`); // Red text
            } else {
                console.log(`Request ${reqNum} ${type} -> ${data}`);
            }
            
            if (completed === totalRequests) {
                console.log('\n--- All requests finished! ---');
            }
        })
        .catch(err => console.error(`Request ${reqNum} failed:`, err.message));
}