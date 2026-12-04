const bcrypt = require('bcryptjs');
const { sql, conectarBanco } = require('./database');

const entrada = process.stdin;
const saida = process.stdout;

let senha = '';

saida.write('Digite a nova senha do administrador: ');

entrada.setRawMode(true);
entrada.resume();
entrada.setEncoding('utf8');

entrada.on('data', async (tecla) => {

    if (tecla === '\u0003') {
        entrada.setRawMode(false);
        process.exit();
    }

    if (tecla === '\r' || tecla === '\n') {

        entrada.setRawMode(false);
        entrada.pause();

        if (senha.length < 8) {
            console.log('\nA senha deve possuir pelo menos 8 caracteres.');
            process.exitCode = 1;
            return;
        }

        try {
            const hash = await bcrypt.hash(senha, 12);

            const pool = await conectarBanco();

            const resultado = await pool.request()
                .input('hash', sql.VarChar(255), hash)
                .input('login', sql.VarChar(50), 'admin_teste')
                .query(`
                    UPDATE dbo.USUARIO
                    SET senha_hash = @hash
                    WHERE login = @login
                      AND ativo = 1;
                `);

            if (resultado.rowsAffected[0] === 1) {
                console.log('\nSenha do administrador atualizada com sucesso!');
            } else {
                console.log('\nNenhum usuário foi atualizado. Verifique o cadastro.');
                process.exitCode = 1;
            }

            await sql.close();

        } catch (erro) {
            console.error('\nErro ao atualizar a senha:', erro.message);
            await sql.close();
            process.exitCode = 1;
        }

        process.exit();
    }

    if (tecla === '\u007f' || tecla === '\b') {
        senha = senha.slice(0, -1);
    } else {
        senha += tecla;
    }
});