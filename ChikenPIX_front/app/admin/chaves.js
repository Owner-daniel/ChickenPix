import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Modal, Pressable, RefreshControl, StyleSheet } from 'react-native';
import AdminLayout, { useAdmin, Botao, cardStyle, estilo, COR } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';

export default function ChavesPorCpf() {
    const admin = useAdmin();
    const [grupos, setGrupos] = useState([]);
    const [carregando, setCarregando] = useState(false);
    const [processando, setProcessando] = useState(false);
    const [confirmacao, setConfirmacao] = useState(null); // { titulo, mensagem, botao, perigo, executar }
    const [aviso, setAviso] = useState(null); // { tipo: 'sucesso' | 'erro', texto }

    const carregar = useCallback(async () => {
        if (!admin) return;
        setCarregando(true);
        try {
            setGrupos(await adminService.listarChavesAgrupadas(admin.id));
        } catch (e) {
            setAviso({ tipo: 'erro', texto: e.message });
        } finally {
            setCarregando(false);
        }
    }, [admin?.id]);

    useEffect(() => {
        carregar();
    }, [carregar]);

    // O aviso some sozinho depois de 3 segundos
    useEffect(() => {
        if (!aviso) return;
        const t = setTimeout(() => setAviso(null), 3000);
        return () => clearTimeout(t);
    }, [aviso]);

    function pedirConfirmacao(config) {
        if (processando) return;
        setConfirmacao(config);
    }

    async function confirmar() {
        const { executar } = confirmacao;
        setConfirmacao(null);
        setProcessando(true);
        try {
            await executar();
        } catch (e) {
            setAviso({ tipo: 'erro', texto: e.message });
        } finally {
            setProcessando(false);
        }
    }

    // Troca o status das chaves na tela sem precisar recarregar a lista
    function atualizarStatus(cpf, chaveId, novoStatus) {
        setGrupos((atual) =>
            atual.map((g) => {
                if (cpf && g.cpf !== cpf) return g;
                return {
                    ...g,
                    chaves: g.chaves.map((c) =>
                        chaveId === null || c.id === chaveId ? { ...c, status: novoStatus } : c
                    ),
                };
            })
        );
    }

    async function suspenderUma(chave) {
        await adminService.suspenderChave(admin.id, chave.id);
        atualizarStatus(null, chave.id, 'SUSPENSA');
        setAviso({ tipo: 'sucesso', texto: 'Chave suspensa!' });
    }

    async function reativarUma(chave) {
        await adminService.reativarChave(admin.id, chave.id);
        atualizarStatus(null, chave.id, 'ATIVA');
        setAviso({ tipo: 'sucesso', texto: 'Chave reativada!' });
    }

    async function suspenderTodas(grupo) {
        await adminService.suspenderChavesDoCpf(admin.id, grupo.cpf);
        atualizarStatus(grupo.cpf, null, 'SUSPENSA');
        setAviso({ tipo: 'sucesso', texto: 'Todas as chaves do CPF foram suspensas!' });
    }

    async function reativarTodas(grupo) {
        await adminService.reativarChavesDoCpf(admin.id, grupo.cpf);
        atualizarStatus(grupo.cpf, null, 'ATIVA');
        setAviso({ tipo: 'sucesso', texto: 'Todas as chaves do CPF foram reativadas!' });
    }

    if (!admin) return null;

    return (
        <AdminLayout titulo="Chaves Pix por CPF">
            {aviso && (
                <View
                    style={[
                        styles.aviso,
                        { backgroundColor: aviso.tipo === 'sucesso' ? COR.verde : COR.erro },
                    ]}
                >
                    <Text style={styles.avisoTexto}>{aviso.texto}</Text>
                </View>
            )}

            <FlatList
                data={grupos}
                keyExtractor={(g) => g.cpf}
                refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}
                ListEmptyComponent={
                    !carregando ? <Text style={estilo.vazio}>Nenhuma chave cadastrada.</Text> : null
                }
                renderItem={({ item }) => {
                    const temAtiva = item.chaves.some((c) => c.status !== 'SUSPENSA');
                    const temSuspensa = item.chaves.some((c) => c.status === 'SUSPENSA');

                    return (
                        <View style={cardStyle}>
                            <Text style={estilo.nome}>{item.usuarioNome}</Text>
                            <Text style={estilo.detalhe}>CPF {item.cpf}</Text>

                            {item.chaves.map((c) => (
                                <View key={c.id} style={styles.linhaChave}>
                                    <View style={styles.infoChave}>
                                        <Text style={estilo.detalhe}>{c.tipo}</Text>
                                        <Text style={estilo.nome} numberOfLines={1}>{c.chave}</Text>
                                        <Text style={estilo.detalhe}>{c.status}</Text>
                                    </View>
                                    {c.status !== 'SUSPENSA' ? (
                                        <Botao
                                            texto="Suspender"
                                            pequeno
                                            perigo
                                            onPress={() =>
                                                pedirConfirmacao({
                                                    titulo: 'Confirmar suspensão',
                                                    mensagem: `Suspender a chave ${c.chave}?`,
                                                    botao: 'Suspender',
                                                    perigo: true,
                                                    executar: () => suspenderUma(c),
                                                })
                                            }
                                        />
                                    ) : (
                                        <Botao
                                            texto="Reativar"
                                            pequeno
                                            onPress={() =>
                                                pedirConfirmacao({
                                                    titulo: 'Confirmar reativação',
                                                    mensagem: `Reativar a chave ${c.chave}?`,
                                                    botao: 'Reativar',
                                                    perigo: false,
                                                    executar: () => reativarUma(c),
                                                })
                                            }
                                        />
                                    )}
                                </View>
                            ))}

                            {temAtiva && (
                                <Botao
                                    texto="Suspender todas do CPF"
                                    secundario
                                    onPress={() =>
                                        pedirConfirmacao({
                                            titulo: 'Confirmar suspensão',
                                            mensagem: `Suspender todas as chaves do CPF ${item.cpf}?`,
                                            botao: 'Suspender',
                                            perigo: true,
                                            executar: () => suspenderTodas(item),
                                        })
                                    }
                                />
                            )}

                            {temSuspensa && (
                                <Botao
                                    texto="Reativar todas do CPF"
                                    secundario
                                    onPress={() =>
                                        pedirConfirmacao({
                                            titulo: 'Confirmar reativação',
                                            mensagem: `Reativar todas as chaves suspensas do CPF ${item.cpf}?`,
                                            botao: 'Reativar',
                                            perigo: false,
                                            executar: () => reativarTodas(item),
                                        })
                                    }
                                />
                            )}
                        </View>
                    );
                }}
            />

            <Modal
                visible={!!confirmacao}
                transparent
                animationType="fade"
                onRequestClose={() => setConfirmacao(null)}
            >
                <Pressable style={styles.fundo} onPress={() => setConfirmacao(null)}>
                    {/* O Pressable interno impede que tocar no cartão feche o modal */}
                    <Pressable style={styles.modal} onPress={() => {}}>
                        <Text style={styles.modalTitulo}>{confirmacao?.titulo}</Text>
                        <Text style={styles.modalTexto}>{confirmacao?.mensagem}</Text>

                        <Botao
                            texto={confirmacao?.botao || 'Confirmar'}
                            perigo={!!confirmacao?.perigo}
                            onPress={confirmar}
                        />
                        <Botao texto="Cancelar" secundario onPress={() => setConfirmacao(null)} />
                    </Pressable>
                </Pressable>
            </Modal>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    aviso: { borderRadius: 10, padding: 12, marginBottom: 12 },
    avisoTexto: { color: '#FFFFFF', fontWeight: '600', textAlign: 'center' },
    linhaChave: {
        flexDirection: 'row',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: COR.claro,
        paddingVertical: 10,
    },
    infoChave: { flex: 1, marginRight: 8 },
    fundo: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modal: {
        width: '100%',
        maxWidth: 420,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
    },
    modalTitulo: { fontSize: 20, fontWeight: 'bold', color: COR.texto, marginBottom: 8 },
    modalTexto: { fontSize: 15, color: '#555555', marginBottom: 12, lineHeight: 22 },
});