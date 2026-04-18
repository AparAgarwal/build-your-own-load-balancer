# Build-Your-Own Load Balancer *(Least Connections + Active Health Checks)*

This repository contains a tiny, runnable load balancer demo built from scratch in Node.js. 

Instead of theoretical textbook definitions, you’ll spin up **three backend servers** and a **simple L7 (HTTP) reverse-proxy load balancer** that:
- Actively probes backend health via `GET /health`
- Routes traffic dynamically using a **least-active-connections** strategy
- Gracefully handles dead nodes and returns `503` when all backends are down

> **Note:** This is an educational sandbox, not production code. It prioritizes clarity over completeness so you can actually "see the moving parts."

---

## What’s in here

- `server.js` — starts 3 Express backend servers (ports **3001–3003**)
- `lb.js` — the load balancer / proxy (port **8080**)
- `test.js` — fires concurrent requests (mix of fast `/` and slow `/slow`) through the LB
- `package.json` — dependencies + `npm start`

---

## Prerequisites

- Node.js **18+** (needed for global `fetch` used by `test.js`)
- npm

---

## Install

From this folder:

```bash
npm install
```

---

## Run the demo (3 terminals)

### Terminal 1 — start the backend servers

```bash
npm start
```

This runs `server.js` and starts:

- http://localhost:3001
- http://localhost:3002
- http://localhost:3003

Each backend exposes:

- `GET /health` → `200 OK`
- `GET /` → responds in ~100ms
- `GET /slow` → responds in ~5s

### Terminal 2 — start the load balancer

```bash
node lb.js
```

The load balancer listens on:

- http://localhost:8080

### Terminal 3 — generate load

```bash
node test.js
```

You should see requests completing, with some slow ones highlighted, and different backend ports appearing in responses.

---

## Quick manual checks

Once everything is running:

```bash
curl http://localhost:8080/
curl http://localhost:8080/slow
```

You should get responses like:

```
Hello from Server on port 3002!
Heavy lifting done by Server on port 3001
```

---

## How the load balancer works (plain English)

### 1) Health checks

In `lb.js`, there’s a loop that runs every 5 seconds.

For each backend server:

- it calls `GET http://localhost:<port>/health`
- if it gets `200`, the backend is considered **healthy**
- on errors (connection refused, etc.), the backend is marked **unhealthy** and removed from rotation

This is the simplest form of “don’t send traffic to dead instances.”

### 2) Least-active-connections routing

When a client request hits the LB:

1. The LB filters to only **healthy** backends
2. It picks the backend with the **smallest `activeConnections` count**
3. It increments that count *before* proxying (so slow requests matter)
4. It decrements the count when the backend finishes responding

Why this is useful in the demo:

- `/slow` requests keep a backend “busy” for ~5 seconds
- least-connections naturally shifts new traffic toward backends that are currently less busy

### 3) Proxying (reverse proxy)

The LB forwards the incoming HTTP request to the selected backend, then pipes the backend response back to the client.

---

## Try a failure scenario (watch the LB adapt)

1. Start everything normally.
2. Kill one backend server process (or stop the entire `npm start` terminal).
3. Watch the LB logs — within ~5 seconds it should mark that backend as dead and stop routing to it.
4. Restart the backend(s) and the LB should add them back into rotation once `/health` returns `200`.

If **all** backends are down, the LB returns:

- `503 Service Unavailable: All backends are down.`

---

## Customization knobs

In `lb.js`:

- change the backend list (`servers` array)
- change the health check interval (currently `5000` ms)

In `server.js`:

- change backend ports (`ports` array)
- tweak simulated latency for `/` and `/slow`

---

## Limitations (intentional)

This is a learning demo, so it skips a lot of real-world concerns:

- `activeConnections` is a *toy metric* (real LBs track connection reuse, streaming, timeouts, client disconnects, etc.)
- no retries, no circuit breaker, no backoff
- no sticky sessions / consistent hashing
- no TLS termination
- no WebSocket support
- minimal error handling

---

## Mental model takeaway

Load balancers are mostly about two things:

1. **Choosing a good target** (routing algorithm)
2. **Knowing who is safe to send traffic to** (health checks)

This repo shows both ideas in the smallest code that still feels “real.”