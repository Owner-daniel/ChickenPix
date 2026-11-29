import React from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TouchableWithoutFeedback,
    ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function MeusDadosModal({ visible, onClose, usuario }) {
    const documentoUsuario =
        usuario?.documento || usuario?.cpf || usuario?.cnpj || '';

    const dadosExibicao = [
        { label: 'Nome completo', valor: usuario?.nome || 'Beatriz Nogueira' },
        { label: 'CPF / CNPJ', valor: documentoUsuario || '619.482.735-09' },
        { label: 'E-mail', valor: usuario?.email || 'beatriz.nogueira08@email.com' },
        { label: 'Telefone', valor: usuario?.telefone || '(88) 99635-1428' },
        { label: 'Agência', valor: usuario?.agencia || '0001' },
        { label: 'Conta', valor: usuario?.conta || '22323231' },
        { label: 'Instituição', valor: usuario?.instituicao || 'ChickenPix S.A.' },
    ];

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={styles.modalContainer}>
                            {/* Cabeçalho */}
                            <View style={styles.header}>
                                <TouchableOpacity onPress={onClose} activeOpacity={0.7}>
                                    <Ionicons name="close" size={26} color="#2D2D2D" />
                                </TouchableOpacity>
                                <Text style={styles.headerTitle}>Meus dados</Text>
                                <View style={styles.headerSpacer} />
                            </View>

                            {/* Lista de dados */}
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.listContent}
                            >
                                {dadosExibicao.map((item) => (
                                    <View key={item.label} style={styles.dadoRow}>
                                        <Text style={styles.dadoLabel}>{item.label}</Text>
                                        <Text style={styles.dadoValor}>{item.valor}</Text>
                                    </View>
                                ))}
                            </ScrollView>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 32,
        maxHeight: '78%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        marginBottom: 8,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#000000',
    },
    headerSpacer: {
        width: 26,
    },
    listContent: {
        paddingBottom: 12,
    },
    dadoRow: {
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    dadoLabel: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 3,
    },
    dadoValor: {
        fontSize: 15,
        fontWeight: '600',
        color: '#000000',
    },
});