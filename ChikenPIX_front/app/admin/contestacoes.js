import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Alert, RefreshControl, StyleSheet } from 'react-native';
import AdminLayout, { useAdmin, Botao, cardStyle, estilo, formatarValor, formatarData, COR } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';

export default function Contestacoes() {
    const admin = useAdmin();
    const [lista, setLista] = useState([]);
    const [carregando, setCarregando] = useState(false);

    const carregar = useCallback(async () => {
        if (!admin) return;
        setCarregando(true);
        try {
            setLista(await adminService.listarContestacoes(admin.id));
        } catch (e) {
            Alert.alert('Erro', e.message);
        } finally {
            setCarregando(false);
        }
    }, [admin?.id]);

    useEffect(() => {
        carregar();
    }, [carregar]);

    function decidir(item, aceitar) {
        const titulo = aceitar ? 'Aceitar contestação' : 'Negar contestação';
        const mensagem = aceitar
            ? `Aceitar e estornar ${formatarValor(item.valor)} para ${item.usuarioNome}?`
            : `Negar a contestação de ${item.usuarioNome}?`;

        Alert.alert(titulo, mensagem, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: aceitar ? 'Aceitar' : 'Negar',
                style: aceitar ? 'default' : 'destructive',
                onPress: async () => {
                    try {
                        if (aceitar) await adminService.aceitarContestacao(admin.id, item.id);
                        else await adminService.negarContestacao(admin.id, item.id);
                        carregar();
                    } catch (e) {
                        Alert.alert('Erro', e.message);
                    }
                },
            },
        ]);
    }

    if (!admin) return null;

    return (
        <AdminLayout titulo="Contestações Pix">
            <FlatList
                data={lista}
                keyExtractor={(c) => c.id}
                refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}
                ListEmptyComponent={
                    !carregando ? <Text style={estilo.vazio}>Nenhuma contestação pendente.</Text> : null
                }
                renderItem={({ item }) => (
                    <View style={cardStyle}>
                        <Text style={estilo.nome}>{formatarValor(item.valor)} • {item.usuarioNome}</Text>
                        <Text style={estilo.detalhe}>CPF {item.usuarioCpf}</Text>
                        <Text style={estilo.detalhe}>Motivo: {item.motivo}</Text>
                        <Text style={estilo.detalhe}>Pedido em {formatarData(item.dataPedido)}</Text>

                        <View style={styles.acoes}>
                            <View style={styles.acao}>
                                <Botao texto="Aceitar" pequeno onPress={() => decidir(item, true)} />
                            </View>
                            <View style={styles.acao}>
                                <Botao texto="Negar" pequeno secundario perigo onPress={() => decidir(item, false)} />
                            </View>
                        </View>
                    </View>
                )}
            />
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    acoes: { flexDirection: 'row', marginTop: 4 },
    acao: { flex: 1, marginHorizontal: 4 },
});   