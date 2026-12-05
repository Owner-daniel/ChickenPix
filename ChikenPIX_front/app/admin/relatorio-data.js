import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, Alert, StyleSheet } from 'react-native';
import AdminLayout, { useAdmin, Botao, cardStyle, estilo, formatarValor, formatarData } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';

function hojeISO() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export default function RelatorioData() {
    const admin = useAdmin();
    const [data, setData] = useState(hojeISO());
    const [transacoes, setTransacoes] = useState(null);
    const [carregando, setCarregando] = useState(false);

    async function buscar() {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
            Alert.alert('Atenção', 'Use o formato AAAA-MM-DD, por exemplo 2026-12-04.');
            return;
        }
        setCarregando(true);
        try {
            setTransacoes(await adminService.relatorioPorData(admin.id, data));
        } catch (e) {
            setTransacoes(null);
            Alert.alert('Erro', e.message);
        } finally {
            setCarregando(false);
        }
    }

    if (!admin) return null;

    return (
        <AdminLayout titulo="Relatório por data">
            <Text style={estilo.rotulo}>Data (AAAA-MM-DD)</Text>
            <TextInput
                style={estilo.input}
                value={data}
                onChangeText={setData}
                placeholder="2026-12-04"
                keyboardType="numbers-and-punctuation"
            />
            <Botao texto={carregando ? 'Buscando...' : 'Buscar'} onPress={buscar} />

            <FlatList
                style={styles.lista}
                data={transacoes || []}
                keyExtractor={(t) => t.id}
                ListEmptyComponent={
                    transacoes ? <Text style={estilo.vazio}>Nenhuma transação nesta data.</Text> : null
                }
                renderItem={({ item }) => (
                    <View style={cardStyle}>
                        <Text style={estilo.nome}>{formatarValor(item.valor)} • {item.status}</Text>
                        <Text style={estilo.detalhe}>
                            De: {item.origemNome} ({item.origemConta})
                        </Text>
                        <Text style={estilo.detalhe}>
                            Para: {item.destinoNome} ({item.destinoConta})
                        </Text>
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