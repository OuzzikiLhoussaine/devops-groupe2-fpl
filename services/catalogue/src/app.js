const express = require('express');
const helmet = require('helmet');
const productsRouter = require('./routes/products');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '100kb' }));

app.use((req, res, next) => {
  req.log = {
    error: (context, message) => console.error(message, context?.error?.message || context),
  };
  next();
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'catalogue' });
});

app.use('/products', productsRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((error, req, res, next) => {
  console.error('Unhandled application error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
