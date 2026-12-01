import { apiRequest } from './api';

export function listarNotificacoesEnviadas(numeroConta) {
    return apiRequest(`/api/notificacoes/${encodeURIComponent(numeroConta)}/enviadas`);
}

export function atualizarCanalNotificacao(numeroConta, canal) {
    return apiRequest(`/api/notificacoes/${encodeURIComponent(numeroConta)}/canal`, {
        method: 'PATCH',
        body: JSON.stringify({ canal }),
    });
}