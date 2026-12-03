require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Proteções e configurações básicas
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Disponibiliza os arquivos da pasta public
app.use(express.static(path.join(__dirname, '..', 'public')));

// Rota inicial para verificar o servidor
app.get('/api/status', (req, res) => {
    res.json({
        sistema: 'PDV Minimercado',
        status: 'Servidor funcionando'
    });
});

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`PDV funcionando em http://localhost:${PORT}`);
});