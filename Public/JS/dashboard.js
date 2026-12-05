document.addEventListener('DOMContentLoaded', async () => {

    // Elementos do cabeçalho
    const nomeUsuario = document.getElementById('nomeUsuario');
    const perfilUsuario = document.getElementById('perfilUsuario');
    const menuPrincipal = document.getElementById('menuPrincipal');
    const btnSair = document.getElementById('btnSair');

    // Consulta a sessão do usuário no servidor
    async function carregarUsuario() {

        try {
            const resposta = await fetch('/api/sessao');

            // Se não estiver autenticado, volta para o login
            if (resposta.status === 401) {
                window.location.href = '/index.html';
                return;
            }

            if (!resposta.ok) {
                throw new Error('Não foi possível consultar a sessão.');
            }

            const dados = await resposta.json();

            // Obtém os dados do usuário
            const usuario = dados.usuario;

            // Exibe os dados no cabeçalho
            nomeUsuario.textContent = usuario.nome_usuario;
            perfilUsuario.textContent = usuario.nome_perfil;

            // Monta o menu conforme o perfil
            carregarMenu(usuario.id_perfil);

        } catch (erro) {
            console.error('Erro:', erro);
            nomeUsuario.textContent = 'Erro ao carregar usuário';
        }
    }

    // Monta o menu de acordo com o perfil
    function carregarMenu(idPerfil) {

        const menus = {
            1: [
                'Início',
                'Vendas',
                'Produtos',
                'Estoque',
                'Compras',
                'Clientes',
                'Fornecedores',
                'Financeiro',
                'Relatórios',
                'Usuários'
            ],

            2: [
                'Início',
                'Vendas',
                'Clientes'
            ],

            3: [
                'Início',
                'Produtos',
                'Estoque',
                'Compras'
            ],

            4: [
                'Início',
                'Vendas',
                'Produtos',
                'Estoque',
                'Compras',
                'Clientes',
                'Fornecedores',
                'Financeiro',
                'Relatórios'
            ],

            5: [
                'Início',
                'Financeiro',
                'Relatórios'
            ]
        };

        const opcoes = menus[idPerfil] || [];

        menuPrincipal.innerHTML = '';

        opcoes.forEach(opcao => {

            const link = document.createElement('a');

            link.href = '#';
            link.textContent = opcao;
            link.classList.add('item-menu');

            menuPrincipal.appendChild(link);

        });
    }

    // Botão para encerrar a sessão
    btnSair.addEventListener('click', async () => {

        try {
            const resposta = await fetch('/api/logout', {
                method: 'POST'
            });

            if (resposta.ok) {
                window.location.href = '/index.html';
            } else {
                alert('Não foi possível encerrar a sessão.');
            }

        } catch (erro) {
            console.error('Erro ao sair:', erro);
            alert('Erro de comunicação com o servidor.');
        }
    });

    // Inicia o carregamento
    carregarUsuario();

});
