
// Localiza os elementos da tela
const formLogin = document.getElementById('formLogin');
const campoUsuario = document.getElementById('usuario');
const campoSenha = document.getElementById('senha');
const mensagem = document.getElementById('mensagem');
const btnEntrar = document.getElementById('btnEntrar');

// Evento de envio do formulário
formLogin.addEventListener('submit', async function (event) {

    // Impede o recarregamento da página
    event.preventDefault();

    // Captura os dados digitados
    const usuario = campoUsuario.value.trim();
    const senha = campoSenha.value;

    // Verifica os campos
    if (usuario === '' || senha === '') {
        mensagem.textContent = 'Preencha o usuário e a senha.';
        mensagem.style.color = '#dc2626';
        return;
    }

    // Bloqueia o botão durante a autenticação
    btnEntrar.disabled = true;
    btnEntrar.textContent = 'Verificando...';

    mensagem.textContent = '';

    try {

        // Envia os dados para o servidor
        const resposta = await fetch('/api/login', {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                usuario: usuario,
                senha: senha
            })
        });

        // Converte a resposta do servidor para JSON
        const dados = await resposta.json();

        if (!resposta.ok) {
            mensagem.textContent = dados.mensagem;
            mensagem.style.color = '#dc2626';
            return;
        }

        // Login realizado
        mensagem.textContent =
            'Bem-vindo, ' + dados.usuario.nome_usuario +
            '! Perfil: ' + dados.usuario.nome_perfil;

        mensagem.style.color = '#087e8b';

        // Limpa a senha após o login
        campoSenha.value = '';

        // Redireciona para o painel principal
        window.location.href = '/dashboard.html';

    } catch (erro) {

        mensagem.textContent =
            'Não foi possível comunicar com o servidor.';

        mensagem.style.color = '#dc2626';

        console.error('Erro na comunicação:', erro);

    } finally {

        // Libera o botão novamente
        btnEntrar.disabled = false;
        btnEntrar.textContent = 'Entrar';

    }

});