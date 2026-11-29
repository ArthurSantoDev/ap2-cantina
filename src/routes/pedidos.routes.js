const { Router } = require('express');
const pedidosController = require('../controllers/pedidosController');

const router = Router();

router.get('/pedidos', pedidosController.listar);
router.get('/pedidos/:id', pedidosController.buscarPorId);
router.post('/pedidos', pedidosController.criar);
router.delete('/pedidos/:id', pedidosController.deletar);

module.exports = router;
