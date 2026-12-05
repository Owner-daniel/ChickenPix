import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Alert, RefreshControl, StyleSheet } from 'react-native';
import AdminLayout, { useAdmin, Botao, cardStyle, estilo, COR } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';

export default function ChavesPorCpf() {
    const admin = useAdmin();
    const [grupos, setGrupos] = useState([]);
    const [carregando, setCarregando] = useState(false);

    const carregar = useCallback(async () => {
        if (!admin) return;
        setCarregando(true);
        try {
            setGrupos(await adminService.listarChavesAgrupadas(admin.id));
        } catch (e) {
            Alert.alert('Erro', e.message);
        } finally {
            setCarregando(false);
        }
    }, [admin?.id]);

    useEffect(() => {
        carregar();
    }, [carregar]);

    function confirmar(mensagem, acao) {
        Alert.alert('Confirmar suspensão', mensagem, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Suspender',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await acao();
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
        <AdminLayout titulo="Chaves Pix por CPF">
            <FlatList
                data={grupos}
                keyExtractor={(g) => g.cpf}
                refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}
                ListEmptyComponent={
                    !carregando ? <Text style={estilo.vazio}>Nenhuma chave cadastrada.</Text> : null
                }
                renderItem={({ item }) => (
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
                                {c.status !== 'SUSPENSA' && (
                                    <Botao
                                        texto="Suspender"
                                        pequeno
                                        perigo
                                        onPress={() =>
                                            confirmar(`Suspender a chave ${c.chave}?`, () =>
                                                adminService.suspenderChave(admin.id, c.id)
                                            )
                                        }
                                    />
                                )}
                            </View>
                        ))}

                        <Botao
                            texto="Suspender todas do CPF"
                            secundario
                            onPress={() =>
                                confirmar(`Suspender todas as chaves do CPF ${item.cpf}?`, () =>
                                    adminService.suspenderChavesDoCpf(admin.id, item.cpf)
                                )
                            }
                        />
                    </View>
                )}
            />
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    linhaChave: {
        flexDirection: 'row',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: COR.claro,
        paddingVertical: 10,
    },
    infoChave: { flex: 1, marginRight: 8 },
});