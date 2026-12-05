import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert, RefreshControl, StyleSheet } from 'react-native';
import AdminLayout, { useAdmin, cardStyle, estilo, formatarData, COR } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';

export default function Atividades() {
    const admin = useAdmin();
    const [grupos, setGrupos] = useState({});
    const [carregando, setCarregando] = useState(false);

    const carregar = useCallback(async () => {
        if (!admin) return;
        setCarregando(true);
        try {
            setGrupos(await adminService.listarAtividades(admin.id));
        } catch (e) {
            Alert.alert('Erro', e.message);
        } finally {
            setCarregando(false);
        }
    }, [admin?.id]);

    useEffect(() => {
        carregar();
    }, [carregar]);

    if (!admin) return null;

    const entradas = Object.entries(grupos);

    return (
        <AdminLayout titulo="Histórico de atividades">
            <ScrollView
                refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}
                contentContainerStyle={styles.conteudo}
            >
                {entradas.length === 0 && !carregando && (
                    <Text style={estilo.vazio}>Nenhuma atividade registrada.</Text>
                )}

                {entradas.map(([usuario, atividades]) => (
                    <View key={usuario} style={cardStyle}>
                        <Text style={estilo.nome}>{usuario}</Text>
                        {[...atividades].reverse().map((a, i) => (
                            <View key={`${a.dataHora}-${i}`} style={styles.linha}>
                                <Text style={styles.tipo}>{a.tipo}</Text>
                                <Text style={estilo.detalhe}>{a.descricao}</Text>
                                <Text style={styles.data}>{formatarData(a.dataHora)}</Text>
                            </View>
                        ))}
                    </View>
                ))}
            </ScrollView>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    conteudo: { paddingBottom: 40 },
    linha: {
        borderTopWidth: 1,
        borderTopColor: COR.claro,
        paddingVertical: 8,
    },
    tipo: { fontSize: 13, fontWeight: 'bold', color: COR.verde },
    data: { fontSize: 12, color: COR.cinza, marginTop: 2 },
});