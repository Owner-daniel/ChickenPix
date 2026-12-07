import { apiRequest } from './api';

const comAdmin = (adminId) => ({
    headers: { 'X-Usuario-Id': String(adminId) },
});

export const adminService = {
    loginAdmin: (email, senha) =>
        apiRequest('/admin/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, senha }),
        }),

    cadastrarAdmin: (adminId, dados) =>
        apiRequest('/admin/auth/cadastrar', {
            method: 'POST',
            body: JSON.stringify(dados),
            ...comAdmin(adminId),
        }),

    listarContasBloqueadas: (adminId) =>
        apiRequest('/admin/contas/bloqueadas', comAdmin(adminId)),

    desbloquearConta: (adminId, numeroConta) =>
        apiRequest(`/admin/contas/${numeroConta}/desbloquear`, {
            method: 'PUT',
            ...comAdmin(adminId),
        }),

    listarChavesAgrupadas: (adminId) =>
        apiRequest('/admin/chaves-pix/agrupadas', comAdmin(adminId)),

    suspenderChave: (adminId, chaveId) =>
        apiRequest(`/admin/chaves-pix/${chaveId}/suspender`, {
            method: 'PATCH',
            ...comAdmin(adminId),
        }),

    suspenderChavesDoCpf: (adminId, cpf) =>
        apiRequest(`/admin/chaves-pix/usuarios/${cpf}/suspender`, {
            method: 'PATCH',
            ...comAdmin(adminId),
        }),

    reativarChave: (adminId, chaveId) =>
        apiRequest(`/admin/chaves-pix/${chaveId}/reativar`, {
            method: 'PATCH',
            ...comAdmin(adminId),
        }),

    reativarChavesDoCpf: (adminId, cpf) =>
        apiRequest(`/admin/chaves-pix/usuarios/${cpf}/reativar`, {
            method: 'PATCH',
            ...comAdmin(adminId),
        }),

    relatorioPorUsuario: (adminId, usuarioId) =>
        apiRequest(`/admin/relatorios/transacoes/usuario/${usuarioId}`, comAdmin(adminId)),

    relatorioPorData: (adminId, data) =>
        apiRequest(`/admin/relatorios/transacoes?data=${data}`, comAdmin(adminId)),

    listarContestacoes: (adminId) =>
        apiRequest('/admin/contestacoes', comAdmin(adminId)),

    aceitarContestacao: (adminId, id) =>
        apiRequest(`/admin/contestacoes/${id}/aceitar`, {
            method: 'POST',
            ...comAdmin(adminId),
        }),

    negarContestacao: (adminId, id) =>
        apiRequest(`/admin/contestacoes/${id}/negar`, {
            method: 'POST',
            ...comAdmin(adminId),
        }),

    listarAtividades: (adminId) =>
        apiRequest('/admin/atividades', comAdmin(adminId)),
};