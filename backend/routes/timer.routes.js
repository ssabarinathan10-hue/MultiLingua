const express = require('express');
const TimerController = require('../controllers/timer.controller');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/', requireRole('admin'), TimerController.listAll);
router.get('/current', requireRole('employee'), TimerController.current);
router.post('/start', requireRole('employee'), TimerController.start);
router.post('/pause', requireRole('employee'), TimerController.pause);
router.post('/resume', requireRole('employee'), TimerController.resume);
router.post('/stop', requireRole('employee'), TimerController.stop);

module.exports = router;
