const sql = require('mssql/msnodesqlv8');

// Configuração da conexão com o SQL Server
const config = {
    server: 'PC-EUGENIO\\SQLEUGENIO',
    database: 'MinimercadoDB',

    options: {
        trustedConnection: true,
        trustServerCertificate: true
    }
};

// Cria a conexão com o banco de dados
async function conectarBanco() {
    try {
        const pool = await sql.connect(config);

        console.log('Conexão com o SQL Server realizada com sucesso!');

        return pool;

    } catch (erro) {
        console.error('Erro ao conectar com o SQL Server:');
        console.error(erro.message);

        throw erro;
    }
}

module.exports = {
    sql,
    conectarBanco
};