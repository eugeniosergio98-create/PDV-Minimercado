
const bcrypt = require('bcryptjs');
const { sql, conectarBanco } = require('./database');

const stdin = process.stdin;
const stdout = process.stdout;

// Solicita uma senha sem exibir os caracteres digitados
function lerSenha(pergunta) {
    return new Promise((resolve, reject) => {
        let senha = '';

        stdout.write(pergunta);
        stdin.setRawMode(true);
        stdin.resume();
        stdin.setEncoding('utf8');

        function receberTecla(tecla) {
            if (tecla === '\u0003') {
                stdin.setRawMode(false);
                stdin.pause();
                stdin.removeListener('data', receberTecla);
                reject(new Error('Operação cancelada.'));
                return;
            }

            if (tecla === '\r' || tecla === '\n') {
                stdin.setRawMode(false);
                stdin.pause();
                stdin.removeListener('data', receberTecla);
                stdout.write('\n');
                resolve(senha);
                return;
            }

            if (tecla === '\u007f' || tecla === '\b') {
                senha = senha.slice(0, -1);
            } else {
                senha += tecla;
            }
        }

        stdin.on('data', receberTecla);
    });
}

async function configurarUsuarios() {
    let pool;

    try {
        console.log('CONFIGURAÇÃO DOS USUÁRIOS DE TESTE\n');
        console.log('Cadastre uma senha individual para cada usuário.');
        console.log('Use pelo menos 8 caracteres.\n');

        const senhas = {
            operador: await lerSenha('Senha do operador_teste: '),
            estoquista: await lerSenha('Senha do estoquista_teste: '),
            gerente: await lerSenha('Senha do gerente_teste: '),
            financeiro: await lerSenha('Senha do financeiro_teste: ')
        };

        for (const [perfil, senha] of Object.entries(senhas)) {
            if (senha.length < 8) {
                throw new Error(
                    `A senha de ${perfil} deve ter pelo menos 8 caracteres.`
                );
            }
        }

        // Gera os hashes bcrypt
        const hashes = {
            operador: await bcrypt.hash(senhas.operador, 12),
            estoquista: await bcrypt.hash(senhas.estoquista, 12),
            gerente: await bcrypt.hash(senhas.gerente, 12),
            financeiro: await bcrypt.hash(senhas.financeiro, 12)
        };

        pool = await conectarBanco();

        const transacao = new sql.Transaction(pool);
        await transacao.begin();

        try {
            // Configura a senha do operador já cadastrado
            const atualizacao = await transacao.request()
                .input('hash', sql.VarChar(255), hashes.operador)
                .query(`
                    UPDATE dbo.USUARIO
                    SET senha_hash = @hash
                    WHERE login = 'operador_teste'
                      AND id_perfil = 2
                      AND ativo = 1;
                `);

            if (atualizacao.rowsAffected[0] !== 1) {
                throw new Error(
                    'Não foi possível atualizar o operador_teste.'
                );
            }

            // Cria os outros três usuários se ainda não existirem
            const novosUsuarios = [
                {
                    nome: 'Estoquista de Teste',
                    login: 'estoquista_teste',
                    perfil: 3,
                    hash: hashes.estoquista
                },
                {
                    nome: 'Gerente de Teste',
                    login: 'gerente_teste',
                    perfil: 4,
                    hash: hashes.gerente
                },
                {
                    nome: 'Financeiro de Teste',
                    login: 'financeiro_teste',
                    perfil: 5,
                    hash: hashes.financeiro
                }
            ];

            for (const usuario of novosUsuarios) {
                await transacao.request()
                    .input('nome', sql.VarChar(100), usuario.nome)
                    .input('login', sql.VarChar(50), usuario.login)
                    .input('hash', sql.VarChar(255), usuario.hash)
                    .input('perfil', sql.Int, usuario.perfil)
                    .query(`
                        IF NOT EXISTS (
                            SELECT 1
                            FROM dbo.USUARIO
                            WHERE login = @login
                        )
                        BEGIN
                            INSERT INTO dbo.USUARIO (
                                nome_usuario,
                                login,
                                senha_hash,
                                id_perfil,
                                ativo
                            )
                            VALUES (
                                @nome,
                                @login,
                                @hash,
                                @perfil,
                                1
                            );
                        END
                    `);
            }

            await transacao.commit();

            console.log('\nUsuários configurados com sucesso!');
            console.log('Operador: senha atualizada.');
            console.log('Estoquista, Gerente e Financeiro: verificados/criados.');

        } catch (erro) {
            await transacao.rollback();
            throw erro;
        }

    } catch (erro) {
        console.error('\nErro:', erro.message);
        process.exitCode = 1;

    } finally {
        if (pool) {
            await sql.close();
        }
    }
}

configurarUsuarios();