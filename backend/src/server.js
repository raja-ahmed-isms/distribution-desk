import app from './app.js';
const port = Number(process.env.PORT || 4000);
const host = process.env.BIND_HOST || '127.0.0.1';
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid TCP port');
const server = app.listen(port, host, () => console.log(`Distribution Desk API listening on ${host}:${port}`));
server.requestTimeout = 30_000;
server.headersTimeout = 35_000;
server.keepAliveTimeout = 5_000;
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
