import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, Alert, StyleSheet } from 'react-native';
import AdminLayout, { useAdmin, Botao, cardStyle, estilo, formatarValor, formatarData, COR } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';

export default function RelatorioUsuario() {
    const admin = useAdmin();
    const [usuarioId, setUsuarioId] = useState('');
    const [transacoes, setTransacoes] = useState(null);
    const [carregando, setCarregando] = useState(false);

    async function buscar() {
        if (!usuarioId.trim()) {
            Alert.alert('Atenção', 'Informe o ID do usuário.');
            return;
        }
        setCarregando(true);
        try {
            setTransacoes(await adminService.relatorioPorUsuario(admin.id, usuarioId.trim()));
        } catch (e) {
            setTransacoes(null);
            Alert.alert('Erro', e.message);
        } finally {
            setCarregando(false);
        }
    }

    if (!admin) return null;

    return (
        <AdminLayout titulo="Relatório por usuário">
            <Text style={estilo.rotulo}>ID do usuário</Text>
            <TextInput
                style={estilo.input}
                value={usuarioId}
                onChangeText={setUsuarioId}
                placeholder="Cole o ID do usuário"
                autoCapitalize="none"
            />
            <Botao texto={carregando ? 'Buscando...' : 'Buscar'} onPress={buscar} />

            <FlatList
                style={styles.lista}
                data={transacoes || []}
                keyExtractor={(t) => t.id}
                ListEmptyComponent={
                    transacoes ? <Text style={estilo.vazio}>Nenhuma transação para este usuário.</Text> : null
                }
                renderItem={({ item }) => (
                    <View style={cardStyle}>
                        <Text style={estilo.nome}>
                            {item.direcao === 'ENVIADA' ? 'Enviada' : 'Recebida'} • {formatarValor(item.valor)}
                        </Text>
                        <Text style={estilo.detalhe}>{item.contraparteNome} ({item.contraparteConta})</Text>
                        <Text style={estilo.detalhe}>Status: {item.status}</Text>
                        <Text style={estilo.detalhe}>{formatarData(item.dataHora)}</Text>
                    </View>
                )}
            />
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    lista: { marginTop: 16 },
});