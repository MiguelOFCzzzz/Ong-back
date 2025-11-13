const express = require('express');
const router = express.Router();
const TeamController = require('../controllers/teamController');
const validate = require('../middlewares/validateRequest');
const { teamMemberSchema } = require('../validators/teamValidator');

router.get('/', TeamController.getAll);
router.get('/:id', TeamController.getById);
router.post('/', validate(teamMemberSchema), TeamController.create);
router.put('/:id', validate(teamMemberSchema), TeamController.update);
router.delete('/:id', TeamController.delete);

module.exports = router;