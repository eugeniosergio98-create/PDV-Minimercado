document.addEventListener('DOMContentLoaded', async () => {

    // ELEMENTOS DA TELA
    const campoBusca = document.getElementById('codigoBarras');
    const resultados = document.getElementById('resultadosPesquisa');
    const listaItens = document.getElementById('listaItensVenda');

    const nomeOperador = document.getElementById('nomeOperador');
    const perfilOperador = document.getElementById('perfilOperador');

    const quantidadeItens = document.getElementById('quantidadeItens');
    const valorTotal = document.getElementById('valorTotal');

    const btnVoltar = document.getElementById('btnVoltar');

    // LISTA TEMPORÁRIA DOS PRODUTOS DA VENDA
    let itensVenda = [];

    let temporizadorPesquisa;

    // FORMATA VALORES EM REAIS
    function formatarMoeda(valor) {
        return Number(valor).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });
    }

    // CARREGA OS DADOS DO OPERADOR
    async function carregarOperador() {

        try {
            const resposta = await fetch('/api/sessao');

            if (resposta.status === 401) {
                window.location.href = '/index.html';
                return;
            }

            if (!resposta.ok) {
                throw new Error('Erro ao consultar sessão.');
            }

            const dados = await resposta.json();
            const usuario = dados.usuario;

            nomeOperador.textContent = usuario.nome_usuario;
            perfilOperador.textContent = usuario.nome_perfil;

        } catch (erro) {
            console.error('Erro ao carregar operador:', erro);
        }
    }

    // ATUALIZA A TABELA E O TOTAL DA VENDA
    function atualizarVenda() {

        listaItens.innerHTML = '';

        let total = 0;
        let quantidadeTotal = 0;

        itensVenda.forEach((produto, indice) => {

            const subtotal = produto.quantidade * produto.preco_venda;

            total += subtotal;
            quantidadeTotal += produto.quantidade;

            const linha = document.createElement('tr');

            const codigo = document.createElement('td');
            codigo.textContent = produto.codigo_interno;

            const nome = document.createElement('td');
            nome.textContent = produto.nome_produto;

            const quantidade = document.createElement('td');

            const inputQuantidade = document.createElement('input');
            inputQuantidade.type = 'number';
            inputQuantidade.min = '1';
            inputQuantidade.step = '1';
            inputQuantidade.value = produto.quantidade;
            inputQuantidade.style.width = '65px';

            inputQuantidade.addEventListener('change', () => {

                const novaQuantidade = Number(inputQuantidade.value);

                if (!Number.isInteger(novaQuantidade) || novaQuantidade < 1) {
                    inputQuantidade.value = produto.quantidade;
                    return;
                }

                produto.quantidade = novaQuantidade;
                atualizarVenda();

            });

            quantidade.appendChild(inputQuantidade);

            const preco = document.createElement('td');
            preco.textContent = formatarMoeda(produto.preco_venda);

            const valorSubtotal = document.createElement('td');
            valorSubtotal.textContent = formatarMoeda(subtotal);

            const acao = document.createElement('td');

            const btnRemover = document.createElement('button');
            btnRemover.type = 'button';
            btnRemover.textContent = 'Remover';
            btnRemover.style.cursor = 'pointer';

            btnRemover.addEventListener('click', () => {

                itensVenda.splice(indice, 1);
                atualizarVenda();

            });

            acao.appendChild(btnRemover);

            linha.append(
                codigo,
                nome,
                quantidade,
                preco,
                valorSubtotal,
                acao
            );

            listaItens.appendChild(linha);

        });

        quantidadeItens.textContent = quantidadeTotal;
        valorTotal.textContent = formatarMoeda(total);

    }

    // ADICIONA UM PRODUTO À VENDA
    function adicionarProduto(produto) {

        const produtoExistente = itensVenda.find(
            item => item.id_produto === produto.id_produto
        );

        if (produtoExistente) {

            produtoExistente.quantidade++;

        } else {

            itensVenda.push({
                id_produto: produto.id_produto,
                codigo_interno: produto.codigo_interno,
                cod_barra: produto.cod_barra,
                nome_produto: produto.nome_produto,
                preco_venda: Number(produto.preco_venda),
                quantidade: 1
            });

        }

        atualizarVenda();

        campoBusca.value = '';
        resultados.innerHTML = '';
        resultados.style.display = 'none';

        campoBusca.focus();

    }

    // PESQUISA PRODUTOS NO BANCO
    async function pesquisarProdutos(termo, leituraAutomatica = false) {

        if (termo.length < 2) {
            resultados.style.display = 'none';
            resultados.innerHTML = '';
            return;
        }

        try {

            const resposta = await fetch(
                '/api/produtos/buscar?termo=' + encodeURIComponent(termo)
            );

            if (!resposta.ok) {
                throw new Error('Erro na pesquisa de produtos.');
            }

            const produtos = await resposta.json();

            // LEITURA AUTOMÁTICA PELO CÓDIGO DE BARRAS
            if (leituraAutomatica) {

                const produtoExato = produtos.find(produto =>
                    produto.cod_barra === termo
                );

                if (produtoExato) {
                    adicionarProduto(produtoExato);
                    return;
                }
            }

            resultados.innerHTML = '';

            if (produtos.length === 0) {

                resultados.innerHTML =
                    '<div class="item-pesquisa">Nenhum produto encontrado.</div>';

                resultados.style.display = 'block';
                return;
            }

            produtos.forEach(produto => {

                const item = document.createElement('div');
                item.classList.add('item-pesquisa');

                const nome = document.createElement('span');
                nome.textContent = produto.nome_produto;

                const preco = document.createElement('span');
                preco.classList.add('preco-pesquisa');
                preco.textContent = formatarMoeda(produto.preco_venda);

                item.append(nome, preco);

                item.addEventListener('click', () => {
                    adicionarProduto(produto);
                });

                resultados.appendChild(item);

            });

            resultados.style.display = 'block';

        } catch (erro) {

            console.error('Erro na pesquisa:', erro);

            resultados.innerHTML =
                '<div class="item-pesquisa">Erro ao pesquisar produtos.</div>';

            resultados.style.display = 'block';

        }
    }

    // DIGITAÇÃO NO CAMPO DE PESQUISA
    campoBusca.addEventListener('input', () => {

        clearTimeout(temporizadorPesquisa);

        const termo = campoBusca.value.trim();

        temporizadorPesquisa = setTimeout(() => {
            pesquisarProdutos(termo);
        }, 300);

    });

    // INCLUSÃO AUTOMÁTICA QUANDO O LEITOR ENVIA ENTER
    campoBusca.addEventListener('keydown', event => {

        if (event.key === 'Enter') {

            event.preventDefault();

            clearTimeout(temporizadorPesquisa);

            const codigo = campoBusca.value.trim();

            if (codigo.length >= 2) {
                pesquisarProdutos(codigo, true);
            }

        }

    });

    // FECHA RESULTADOS AO CLICAR FORA
    document.addEventListener('click', event => {

        if (!event.target.closest('.pesquisa-produto')) {
            resultados.style.display = 'none';
        }

    });

    // VOLTA AO PAINEL
    btnVoltar.addEventListener('click', () => {
        window.location.href = '/dashboard.html';
    });

    // INICIALIZAÇÃO
    await carregarOperador();
    atualizarVenda();

});