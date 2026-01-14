const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const { protect, validateRole } = require('../middleware/auth');
const { validateFeature } = require('../middleware/validateFeature');
const { tenantFilter } = require('../middleware/tenantFilter');

router.use(protect);
router.use(tenantFilter);
router.use(validateFeature('expenses'));

router.post('/', validateRole('admin', 'superadmin'), expenseController.createExpense);
router.get('/', expenseController.getExpenses);
router.get('/summary', expenseController.getExpensesSummary);
router.get('/:id', expenseController.getExpenseById);
router.put('/:id', validateRole('admin', 'superadmin'), expenseController.updateExpense);
router.delete('/:id', validateRole('admin', 'superadmin'), expenseController.deleteExpense);

module.exports = router;
