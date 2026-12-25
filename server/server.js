const express = require('express');
const cors = require('cors');
const path = require('path');
const verifyPayment = require('../api/verify-payment');
const webhookPayment = require('../api/webhooks/payment');
const subStatus = require('../api/subscription-status');
const fixturesHandler = require('../api/fixtures');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

app.get('/api/fixtures', fixturesHandler);
app.get('/api/subscription-status', subStatus);
app.post('/api/verify-payment', verifyPayment);
app.all('/api/webhooks/payment', webhookPayment);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`PronoSport-IA local server running on http://localhost:${PORT}`);
});
