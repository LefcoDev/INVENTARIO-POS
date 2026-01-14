const express = require('express');
const router = express.Router();
const { suggestPOs, createPODraft, receivePOById, listPOs, getPOById, updatePO, getPOAudits } = require('../controllers/purchaseController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/suggestions', suggestPOs);
router.get('/', listPOs);
router.get('/:id', getPOById);
router.get('/:id/audits', getPOAudits);
router.post('/', createPODraft);
router.post('/:id/receive', receivePOById);
router.put('/:id', updatePO);

module.exports = router;
