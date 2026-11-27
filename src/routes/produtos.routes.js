const { Router } = require('express');
const produtosController = require('../controllers/produtosController');

const router = Router();

router.get('/produtos', produtosController.listar);
router.get('/produtos/:id', produtosController.buscarPorId);
router.post('/produtos', produtosController.criar);
router.put('/produtos/:id', produtosController.atualizar);
router.delete('/produtos/:id', produtosController.deletar);

module.exports = router;
