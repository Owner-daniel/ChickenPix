import { apiRequest } from './api';

const comUsuario = (usuarioId) => ({
    headers: { 'X-Usuario-Id': String(usuarioId) },
});

export function criarContestacao(usuarioId, transacaoId, motivo) {
    return apiRequest('/contestacoes-pix', {
        method: 'POST',
        body: JSON.stringify({ transacaoId, motivo }),
        ...comUsuario(usuarioId),
    });
}

// Contestações do próprio usuário, da mais recente para a mais antiga
export function listarMinhasContestacoes(usuarioId) {
    return apiRequest('/contestacoes-pix', comUsuario(usuarioId));
}
