require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const path = require('path');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const {
    exigirAutenticacao,
    exigirPerfil
} = require('./middlewares/autenticacao');

const { sql, conectarBanco } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Proteções e configurações básicas
app.use(helmet());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuração das sessões
app.use(session({
    secret: process.env.SESSION_SECRET || 'chave-temporaria-desenvolvimento',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 30 * 60 * 1000
    }
}));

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

// Rota de autenticação do usuário
app.post('/api/login', async (req, res) => {

    const { usuario, senha } = req.body;

    if (!usuario || !senha) {
        return res.status(400).json({
            mensagem: 'Informe o usuário e a senha.'
        });
    }

    try {
        const pool = await conectarBanco();

        const resultado = await pool.request()
            .input('login', sql.VarChar(50), usuario.trim())
            .query(`
                SELECT
                    U.id_usuario,
                    U.nome_usuario,
                    U.login,
                    U.senha_hash,
                    U.id_perfil,
                    P.nome_perfil
                FROM dbo.USUARIO U
                INNER JOIN dbo.PERFIL P
                    ON P.id_perfil = U.id_perfil
                WHERE U.login = @login
                  AND U.ativo = 1
                  AND P.ativo = 1;
            `);

        if (resultado.recordset.length === 0) {
            return res.status(401).json({
                mensagem: 'Usuário ou senha inválidos.'
            });
        }

        const dadosUsuario = resultado.recordset[0];

        const senhaValida = await bcrypt.compare(
            senha,
            dadosUsuario.senha_hash
        );

        if (!senhaValida) {
            return res.status(401).json({
                mensagem: 'Usuário ou senha inválidos.'
            });
        }

        req.session.regenerate((erro) => {

            if (erro) {
                return res.status(500).json({
                    mensagem: 'Não foi possível iniciar a sessão.'
                });
            }

            req.session.usuario = {
                id_usuario: dadosUsuario.id_usuario,
                nome_usuario: dadosUsuario.nome_usuario,
                login: dadosUsuario.login,
                id_perfil: dadosUsuario.id_perfil,
                nome_perfil: dadosUsuario.nome_perfil
            };

            req.session.save((erroSalvar) => {

                if (erroSalvar) {
                    return res.status(500).json({
                        mensagem: 'Não foi possível salvar a sessão.'
                    });
                }

                return res.json({
                    mensagem: 'Login realizado com sucesso!',
                    usuario: req.session.usuario
                });

            });
        });

    } catch (erro) {
        console.error('Erro no login:', erro.message);

        return res.status(500).json({
            mensagem: 'Erro interno ao realizar o login.'
        });
    }
});


// Rota para encerrar a sessão do usuário
app.post('/api/logout', exigirAutenticacao, (req, res) => {

    req.session.destroy((erro) => {

        if (erro) {
            return res.status(500).json({
                mensagem: 'Erro ao encerrar a sessão.'
            });
        }

        res.clearCookie('connect.sid', {
            httpOnly: true,
            sameSite: 'lax',
            secure: false
        });

        return res.json({
            mensagem: 'Sessão encerrada com sucesso!'
        });
    });
});

// Consulta os dados do usuário autenticado
app.get('/api/sessao', exigirAutenticacao, (req, res) => {

    res.json({
        autenticado: true,
        usuario: req.session.usuario
    });

});

// TESTES DE PERMISSÃO DOS PERFIS

// Administrador - perfil 1
app.get('/api/teste/administrador',
    exigirAutenticacao,
    exigirPerfil(1),
    (req, res) => {
        res.json({
            acesso: 'Permitido',
            perfil: 'Administrador'
        });
    }
);

// Operador de caixa - perfil 2
app.get('/api/teste/operador',
    exigirAutenticacao,
    exigirPerfil(2),
    (req, res) => {
        res.json({
            acesso: 'Permitido',
            perfil: 'Operador de caixa'
        });
    }
);

// Estoquista - perfil 3
app.get('/api/teste/estoquista',
    exigirAutenticacao,
    exigirPerfil(3),
    (req, res) => {
        res.json({
            acesso: 'Permitido',
            perfil: 'Estoquista'
        });
    }
);

// Gerente - perfil 4
app.get('/api/teste/gerente',
    exigirAutenticacao,
    exigirPerfil(4),
    (req, res) => {
        res.json({
            acesso: 'Permitido',
            perfil: 'Gerente'
        });
    }
);

// Financeiro - perfil 5
app.get('/api/teste/financeiro',
    exigirAutenticacao,
    exigirPerfil(5),
    (req, res) => {
        res.json({
            acesso: 'Permitido',
            perfil: 'Financeiro'
        });
    }
);

// PESQUISA DE PRODUTOS PARA O PDV
app.get('/api/produtos/buscar', exigirAutenticacao, async (req, res) => {

    try {

        const termo = (req.query.termo || '').trim();

        // Exige pelo menos dois caracteres
        if (termo.length < 2) {
            return res.json([]);
        }

        const pool = await conectarBanco();

        const resultado = await pool.request()
            .input('termo', sql.VarChar(120), termo)
            .input('codigo', sql.VarChar(30), termo)
            .query(`
                SELECT TOP 20
                    id_produto,
                    codigo_interno,
                    cod_barra,
                    nome_produto,
                    preco_venda
                FROM PRODUTO
                WHERE ativo = 1
                  AND (
                      nome_produto LIKE '%' + @termo + '%'
                      OR codigo_interno = @termo
                      OR cod_barra = @codigo
                  )
                ORDER BY nome_produto;
            `);

        return res.json(resultado.recordset);

    } catch (erro) {

        console.error('Erro ao pesquisar produtos:', erro);

        return res.status(500).json({
            mensagem: 'Erro ao pesquisar produtos.'
        });

    }

});

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`PDV funcionando em http://localhost:${PORT}`);
});