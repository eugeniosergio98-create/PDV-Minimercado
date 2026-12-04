require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const path = require('path');

const { conectarBanco } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Proteções e configurações básicas
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Disponibiliza os arquivos da pasta public
app.use(express.static(path.join(__dirname, '..', 'public')));

// Rota para verificar o servidor
app.get('/api/status', (req, res) => {
    res.json({
        sistema: 'PDV - Mercantil Cruzeiro Frios',
        status: 'Servidor funcionando'
    });
});

// Rota para verificar o banco de dados
app.get('/api/status-banco', async (req, res) => {
    try {
        const pool = await conectarBanco();

        const resultado = await pool.request().query(`
            SELECT DB_NAME() AS banco
        `);

        res.json({
            status: 'Conectado',
            banco: resultado.recordset[0].banco
        });

    } catch (erro) {
        res.status(500).json({
            status: 'Erro na conexão',
            mensagem: 'Não foi possível acessar o banco de dados.'
        });
    }
});

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`PDV funcionando em http://localhost:${PORT}`);
});