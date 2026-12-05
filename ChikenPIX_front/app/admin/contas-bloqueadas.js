import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Alert, RefreshControl } from 'react-native';
import AdminLayout, { useAdmin, Botao, cardStyle, estilo } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';

export default function ContasBloqueadas() {
    const admin = useAdmin();
    const [contas, setContas] = useState([]);
    const [carregando, setCarregando] = useState(false);

    const carregar = useCallback(async () => {
        if (!admin) return;
        setCarregando(true);
        try {
            setContas(await adminService.listarContasBloqueadas(admin.id));
        } catch (e) {
            Alert.alert('Erro', e.message);
        } finally {
            setCarregando(false);
        }
    }, [admin?.id]);

    useEffect(() => {
        carregar();
    }, [carregar]);

    function desbloquear(numeroConta) {
        Alert.alert('Desbloquear conta', `Confirmar o desbloqueio da conta ${numeroConta}?`, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Desbloquear',
                onPress: async () => {
                    try {
                        await adminService.desbloquearConta(admin.id, numeroConta);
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
        <AdminLayout titulo="Contas bloqueadas">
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
                        <Botao texto="Desbloquear" onPress={() => desbloquear(item.numeroConta)} />
                    </View>
                )}
            />
        </AdminLayout>
    );
}