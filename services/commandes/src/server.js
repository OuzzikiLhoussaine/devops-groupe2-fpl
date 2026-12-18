const app = require('./app');

const port = Number(process.env.PORT || 3002);
const server = app.listen(port, () => {
  console.log(`Commandes service listening on port ${port}`);
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down commandes service`);
  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
