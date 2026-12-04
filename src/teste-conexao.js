const { sql, conectarBanco } = require('./database');

async function testarConexao() {
    try {
        const pool = await conectarBanco();

        const resultado = await pool.request().query(`
            SELECT
                DB_NAME() AS banco,
                @@SERVERNAME AS servidor,
                GETDATE() AS data_hora
        `);

        console.log('Dados da conexão:');
        console.table(resultado.recordset);

        await sql.close();

    } catch (erro) {
        console.error('Não foi possível testar a conexão.');

        await sql.close();
        process.exitCode = 1;
    }
}

testarConexao();