import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Modal, Pressable, RefreshControl, StyleSheet } from 'react-native';
import AdminLayout, { useAdmin, Botao, cardStyle, estilo, formatarValor, formatarData, COR } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';

export default function Contestacoes() {
    const admin = useAdmin();
    const [lista, setLista] = useState([]);
    const [carregando, setCarregando] = useState(false);
    const [processando, setProcessando] = useState(false);
    const [decisao, setDecisao] = useState(null); // { item, aceitar }
    const [aviso, setAviso] = useState(null); // { tipo: 'sucesso' | 'erro', texto }

    const carregar = useCallback(async () => {
        if (!admin) return;
        setCarregando(true);
        try {
            setLista(await adminService.listarContestacoes(admin.id));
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

    function pedirDecisao(item, aceitar) {
        if (processando) return;
        setDecisao({ item, aceitar });
    }

    async function confirmar() {
        const { item, aceitar } = decisao;
        setDecisao(null);
        setProcessando(true);
        try {
            if (aceitar) await adminService.aceitarContestacao(admin.id, item.id);
            else await adminService.negarContestacao(admin.id, item.id);

            setLista((atual) => atual.filter((c) => c.id !== item.id));
            setAviso({
                tipo: 'sucesso',
                texto: aceitar ? 'Contestação aceita! Valor estornado.' : 'Contestação negada.',
            });
        } catch (e) {
            setAviso({ tipo: 'erro', texto: e.message });
            // 409 = outra pessoa já tratou essa contestação; atualiza a lista
            if (e.status === 409) carregar();
        } finally {
            setProcessando(false);
        }
    }

    if (!admin) return null;

    const item = decisao?.item;
    const aceitar = !!decisao?.aceitar;

    return (
        <AdminLayout titulo="Contestações Pix">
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
                data={lista}
                keyExtractor={(c) => c.id}
                refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}
                ListEmptyComponent={
                    !carregando ? <Text style={estilo.vazio}>Nenhuma contestação pendente.</Text> : null
                }
                renderItem={({ item: c }) => (
                    <View style={cardStyle}>
                        <Text style={estilo.nome}>{formatarValor(c.valor)} • {c.usuarioNome}</Text>
                        <Text style={estilo.detalhe}>CPF {c.usuarioCpf}</Text>
                        <Text style={estilo.detalhe}>Motivo: {c.motivo}</Text>
                        <Text style={estilo.detalhe}>Pedido em {formatarData(c.dataPedido)}</Text>

                        <View style={styles.acoes}>
                            <View style={styles.acao}>
                                <Botao texto="Aceitar" pequeno onPress={() => pedirDecisao(c, true)} />
                            </View>
                            <View style={styles.acao}>
                                <Botao texto="Negar" pequeno perigo onPress={() => pedirDecisao(c, false)} />
                            </View>
                        </View>
                    </View>
                )}
            />

            <Modal
                visible={!!decisao}
                transparent
                animationType="fade"
                onRequestClose={() => setDecisao(null)}
            >
                <Pressable style={styles.fundo} onPress={() => setDecisao(null)}>
                    {/* O Pressable interno impede que tocar no cartão feche o modal */}
                    <Pressable style={styles.modal} onPress={() => {}}>
                        <Text style={styles.modalTitulo}>
                            {aceitar ? 'Aceitar contestação?' : 'Negar contestação?'}
                        </Text>
                        <Text style={styles.modalTexto}>
                            {aceitar
                                ? `Estornar ${formatarValor(item?.valor)} para ${item?.usuarioNome}? O valor será debitado do recebedor e devolvido ao pagador.`
                                : `Negar a contestação de ${item?.usuarioNome}? A transação continuará válida.`}
                        </Text>
                        <Text style={styles.modalMotivo}>Motivo informado: {item?.motivo}</Text>

                        <Botao
                            texto={aceitar ? 'Aceitar e estornar' : 'Negar'}
                            perigo={!aceitar}
                            onPress={confirmar}
                        />
                        <Botao texto="Cancelar" secundario onPress={() => setDecisao(null)} />
                    </Pressable>
                </Pressable>
            </Modal>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    aviso: { borderRadius: 10, padding: 12, marginBottom: 12 },
    avisoTexto: { color: '#FFFFFF', fontWeight: '600', textAlign: 'center' },
    acoes: { flexDirection: 'row', marginTop: 4 },
    acao: { flex: 1, marginHorizontal: 4 },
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
    modalTexto: { fontSize: 15, color: '#555555', lineHeight: 22, marginBottom: 8 },
    modalMotivo: { fontSize: 14, color: '#6B6B6B', fontStyle: 'italic', marginBottom: 12 },
});
