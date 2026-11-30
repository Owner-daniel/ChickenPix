import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const VERDE = '#00A88F';
const VERDE_CLARO = '#BCEBE3';
const CINZA_CIRCULO = '#C8C8C8';

const formatarHora = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const formatarValor = (valor) =>
    Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const rotuloStatus = (status, enviada) => {
    switch (status) {
        case 'CONCLUIDA': return enviada ? 'Enviado' : 'Recebido';
        case 'CANCELADA': return 'Cancelado';
        case 'PENDENTE': return 'Pendente';
        case 'ESTORNADA': return 'Estornado';
        default: return status || '';
    }
};

const corStatus = (status) => {
    if (status === 'CANCELADA') return '#D32F2F';
    if (status === 'PENDENTE') return '#E69100';
    return '#757575';
};

/**
 * item: { id, valor, status, dataHora, direcao: 'ENVIADO' | 'RECEBIDO', contraparteNome }
 * mostrarStatus: true no extrato (sempre mostra o status). Na home, só mostra se não for concluída.
 */
export default function ItemTransacao({ item, mostrarStatus = false }) {
    const enviada = item.direcao === 'ENVIADO';
    const cancelada = item.status === 'CANCELADA';
    const exibirStatus = mostrarStatus || item.status !== 'CONCLUIDA';

    const hora = formatarHora(item.dataHora);
    const sinal = enviada ? '-' : '+';

    return (
        <View style={styles.linha}>
            <View style={[styles.circulo, { backgroundColor: enviada ? CINZA_CIRCULO : VERDE_CLARO }]}>
                <Ionicons name={enviada ? 'arrow-up' : 'arrow-down'} size={24} color="#1A1A1A" />
            </View>

            <View style={styles.meio}>
                <Text style={styles.nome} numberOfLines={1}>{item.contraparteNome}</Text>
                <Text style={styles.sub}>
                    {hora} - Pix
                    {exibirStatus && (
                        <Text style={{ color: corStatus(item.status), fontWeight: '600' }}>
                            {'  •  '}{rotuloStatus(item.status, enviada)}
                        </Text>
                    )}
                </Text>
            </View>

            <Text
                style={[
                    styles.valor,
                    { color: enviada ? '#000000' : VERDE },
                    cancelada && styles.valorCancelado,
                ]}
            >
                {sinal} {formatarValor(item.valor)}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    circulo: {
        width: 48, height: 48, borderRadius: 24,
        alignItems: 'center', justifyContent: 'center',
    },
    meio: { flex: 1, marginLeft: 14, marginRight: 8 },
    nome: { fontSize: 16, fontWeight: 'bold', color: '#000000' },
    sub: { fontSize: 13, color: '#757575', marginTop: 2 },
    valor: { fontSize: 16, fontWeight: 'bold' },
    valorCancelado: { color: '#9E9E9E', textDecorationLine: 'line-through' },
});
