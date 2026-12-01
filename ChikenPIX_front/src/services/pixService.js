
import { apiRequest } from './api';

export function buscarConta(numeroConta) {
    return apiRequest(`/contas/${encodeURIComponent(numeroConta)}`);
}

export function buscarExtrato(numeroConta) {
    return apiRequest(`/extrato/${encodeURIComponent(numeroConta)}`);
}

export function listarTransacoes() {
    return apiRequest('/transacoes');
}

export function dataBrParaLocalDateTimeISO(dataBr, hora = '09', minuto = '00', segundo = '00') {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dataBr ?? '').trim());
    if (!match) return null;
    const [, dia, mes, ano] = match;
    return `${ano}-${mes}-${dia}T${hora}:${minuto}:${segundo}`;
}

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

export function agendarPix({
                               origem,
                               chaveDestino,
                               valor,
                               senha,
                               dataAgendamento,
                               latitude = null,
                               longitude = null,
                               localizacao = null,
                           }) {
    return apiRequest('/pix/agendar', {
        method: 'POST',
        body: JSON.stringify({
            origem,
            chaveDestino,
            valor,
            senha,
            dataAgendamento,
            latitude,
            longitude,
            localizacao,
        }),
    });
}

export function concluirTransacao(id, senha) {
    return apiRequest(`/transacoes/${encodeURIComponent(id)}/concluir`, {
        method: 'PATCH',
        body: JSON.stringify({ senha }),
    });
}

export function cancelarTransacao(id) {
    return apiRequest(`/transacoes/${encodeURIComponent(id)}/cancelar`, {
        method: 'PATCH',
    });
}

export function buscarLimite(numeroConta) {
    return apiRequest(`/contas/${encodeURIComponent(numeroConta)}/limite`);
}

export function alterarLimite(numeroConta, novoLimite) {
    return apiRequest(`/contas/${encodeURIComponent(numeroConta)}/limite`, {
        method: 'PATCH',
        body: JSON.stringify({ novoLimite }),
    });
}

export function listarChaves(numConta) {
    return apiRequest(`/chavespix/conta/${encodeURIComponent(numConta)}`);
}

export function cadastrarChave({ numConta, tipo, chave }) {
    return apiRequest('/chavespix/cadastrar', {
        method: 'POST',
        body: JSON.stringify({ numConta, tipo, chave }),
    });
}

export function removerChave({ numConta, tipo }) {
    return apiRequest('/chavespix/remover', {
        method: 'DELETE',
        body: JSON.stringify({ numConta, tipo }),
    });
}

export function suspenderChave({ numConta, tipo }) {
    return apiRequest(
        `/chavespix/${encodeURIComponent(numConta)}/${encodeURIComponent(String(tipo).toLowerCase())}/suspender`,
        { method: 'PATCH' }
    );
}

export function reativarChave({ numConta, tipo }) {
    return apiRequest(
        `/chavespix/${encodeURIComponent(numConta)}/${encodeURIComponent(String(tipo).toLowerCase())}/ativar`,
        { method: 'PATCH' }
    );
}