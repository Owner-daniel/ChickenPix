import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Modal, Pressable, StyleSheet, RefreshControl } from 'react-native';
import AdminLayout, { useAdmin, Botao, cardStyle, estilo, COR } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';

export default function ContasBloqueadas() {
    const admin = useAdmin();
    const [contas, setContas] = useState([]);
    const [carregando, setCarregando] = useState(false);
    const [processando, setProcessando] = useState(null); // numeroConta em andamento
    const [contaSelecionada, setContaSelecionada] = useState(null); // conta no modal de confirmação
    const [aviso, setAviso] = useState(null); // { tipo: 'sucesso' | 'erro', texto }

    const carregar = useCallback(async () => {
        if (!admin) return;
        setCarregando(true);
        try {
            setContas(await adminService.listarContasBloqueadas(admin.id));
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

    async function confirmarDesbloqueio() {
        const numeroConta = contaSelecionada?.numeroConta;
        setContaSelecionada(null);
        if (!numeroConta || processando) return;

        setProcessando(numeroConta);
        try {
            await adminService.desbloquearConta(admin.id, numeroConta);
            setContas((atual) => atual.filter((c) => c.numeroConta !== numeroConta));
            setAviso({ tipo: 'sucesso', texto: 'Conta reativada!' });
        } catch (e) {
            setAviso({ tipo: 'erro', texto: e.message });
        } finally {
            setProcessando(null);
        }
    }

    if (!admin) return null;

    return (
        <AdminLayout titulo="Contas bloqueadas">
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
                data={contas}
                keyExtractor={(c) => c.numeroConta}
                refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}
                ListEmptyComponent={
                    !carregando ? <Text style={estilo.vazio}>Nenhuma conta bloqueada.</Text> : null
                }
                renderItem={({ item }) => (
                    <View style={cardStyle}>
                        <Text style={estilo.nome}>{item.usuarioNome}</Text>
                        <Text style={estilo.detalhe}>Conta {item.numeroConta}</Text>
                        <Text style={estilo.detalhe}>CPF {item.usuarioCpf}</Text>
                        <Botao
                            texto={processando === item.numeroConta ? 'Desbloqueando...' : 'Desbloquear'}
                            onPress={() => !processando && setContaSelecionada(item)}
                        />
                    </View>
                )}
            />

            <Modal
                visible={!!contaSelecionada}
                transparent
                animationType="fade"
                onRequestClose={() => setContaSelecionada(null)}
            >
                <Pressable style={styles.fundo} onPress={() => setContaSelecionada(null)}>
                    {/* O Pressable interno impede que tocar no cartão feche o modal */}
                    <Pressable style={styles.modal} onPress={() => {}}>
                        <Text style={styles.modalTitulo}>Desbloquear conta?</Text>
                        <Text style={styles.modalTexto}>
                            A conta de{' '}
                            <Text style={styles.negrito}>{contaSelecionada?.usuarioNome}</Text>
                            {' '}({contaSelecionada?.numeroConta}) voltará a realizar transações.
                        </Text>

                        <Botao texto="Desbloquear" onPress={confirmarDesbloqueio} />
                        <Botao texto="Cancelar" secundario onPress={() => setContaSelecionada(null)} />
                    </Pressable>
                </Pressable>
            </Modal>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    aviso: { borderRadius: 10, padding: 12, marginBottom: 12 },
    avisoTexto: { color: '#FFFFFF', fontWeight: '600', textAlign: 'center' },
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
    negrito: { fontWeight: '600', color: COR.texto },
});
