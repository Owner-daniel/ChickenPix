
import { apiRequest } from './api';

export function buscarConta(numeroConta) {
    return apiRequest(`/contas/${encodeURIComponent(numeroConta)}`);
}

export function buscarNotificacoes(numeroConta) {
    return apiRequest(`/api/notificacoes/${encodeURIComponent(numeroConta)}`);
}

export function listarTransacoes() {
    return apiRequest('/transacoes');
}

// Passo 1 do Pix: cria a transação PENDENTE (não mexe em saldo e não pede senha)
export function criarPix({
                             origem,
                             chaveDestino,
                             valor,
                             latitude,
                             longitude,
                             localizacao,
                         }) {
    return apiRequest('/pix', {
        method: 'POST',
        body: JSON.stringify({
            origem,
            chaveDestino,
            valor,
            latitude,
            longitude,
            localizacao,
        }),
    });
}

// Passo 2 (Confirmar): valida a senha, debita, credita e conclui
export function concluirTransacao(id, senha) {
    return apiRequest(`/transacoes/${encodeURIComponent(id)}/concluir`, {
        method: 'PATCH',
        body: JSON.stringify({ senha }),
    });
}

// Passo 2 (Cancelar)
export function cancelarTransacao(id) {
    return apiRequest(`/transacoes/${encodeURIComponent(id)}/cancelar`, {
        method: 'PATCH',
    });
}

export function buscarLimite(numeroConta) {
    return apiRequest(`/contas/${encodeURIComponent(numeroConta)}/limite`);
}

// O back espera PATCH com { novoLimite }
export function alterarLimite(numeroConta, novoLimite) {
    return apiRequest(`/contas/${encodeURIComponent(numeroConta)}/limite`, {
        method: 'PATCH',
        body: JSON.stringify({ novoLimite }),
    });
}

