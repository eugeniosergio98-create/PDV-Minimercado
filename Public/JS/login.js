// Localiza o formulário e os campos
const formLogin = document.getElementById('formLogin');
const campoUsuario = document.getElementById('usuario');
const campoSenha = document.getElementById('senha');
const mensagem = document.getElementById('mensagem');

// Evento de envio do formulário
formLogin.addEventListener('submit', function (event) {

    // Impede o recarregamento da página
    event.preventDefault();

    // Captura os valores digitados
    const usuario = campoUsuario.value.trim();
    const senha = campoSenha.value;

    // Verifica se os campos foram preenchidos
    if (usuario === '' || senha === '') {

        mensagem.textContent = 'Preencha o usuário e a senha.';
        mensagem.style.color = '#dc2626';

        return;
    }

    // Teste inicial: ainda não autentica no banco
    mensagem.textContent = 'Campos preenchidos! Formulário funcionando.';
    mensagem.style.color = '#087e8b';

});