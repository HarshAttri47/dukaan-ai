const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { processCommand } = require('../controllers/aiController');

router.use(auth);
router.post('/command', processCommand);

module.exports = router;