/**
 * Verifica se o usuário está autenticado.
 */
function exigirAutenticacao(req, res, next) {

    if (!req.session || !req.session.usuario) {
        return res.status(401).json({
            mensagem: 'Acesso não autorizado. Faça login.'
        });
    }

    next();
}

/**
 * Verifica se o usuário possui um dos perfis permitidos.
 */
function exigirPerfil(...perfisPermitidos) {

    return (req, res, next) => {

        // Confere se existe usuário autenticado
        if (!req.session || !req.session.usuario) {
            return res.status(401).json({
                mensagem: 'Acesso não autorizado. Faça login.'
            });
        }

       const perfilUsuario = req.session.usuario.id_perfil;

// Administrador possui acesso completo às rotas protegidas por perfil
if (perfilUsuario === 1) {
    return next();
}

// Confere se o perfil está autorizado
if (!perfisPermitidos.includes(perfilUsuario)) {
    return res.status(403).json({
        mensagem: 'Você não possui permissão para acessar este recurso.'
    });
}
        next();
    };
}

module.exports = {
    exigirAutenticacao,
    exigirPerfil
};