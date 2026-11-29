import React from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';

export default function DadosBancariosModal({ visible, onClose, usuario }) {
    const nome = usuario?.nome || '';
    const agencia = usuario?.agencia || '';
    const conta = usuario?.conta || '';
    const instituicao = usuario?.instituicao || '';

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
                                <Text style={styles.headerTitle}>Dados da conta</Text>
                                <View style={styles.headerSpacer} />
                            </View>

                            {/* Avatar e Nome */}
                            <View style={styles.profileSection}>
                                <View style={styles.avatarCircle}>
                                    <Feather name="user" size={32} color="#2D2D2D" />
                                </View>
                                <View style={styles.profileTextContainer}>
                                    <Text style={styles.nomeText}>{nome}</Text>
                                </View>
                            </View>

                            {/* Informações bancárias ampliadas */}
                            <View style={styles.infoCard}>
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Agência</Text>
                                    <Text style={styles.infoValue}>{agencia}</Text>
                                </View>

                                <View style={styles.divider} />

                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Conta</Text>
                                    <Text style={styles.infoValue}>{conta}</Text>
                                </View>

                                <View style={styles.divider} />

                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Instituição</Text>
                                    <Text style={styles.infoValue}>{instituicao}</Text>
                                </View>
                            </View>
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
        paddingBottom: 40,
        minHeight: '55%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#000000',
    },
    headerSpacer: {
        width: 26,
    },
    profileSection: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    avatarCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#BCEBE3',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    profileTextContainer: {
        flex: 1,
    },
    nomeText: {
        fontSize: 20,
        fontWeight: '700',
        color: '#000000',
    },
    infoCard: {
        backgroundColor: '#F8F9FA',
        borderRadius: 16,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: '#EEEEEE',
    },
    infoRow: {
        paddingVertical: 14,
    },
    infoLabel: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 4,
    },
    infoValue: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000000',
    },
    divider: {
        height: 1,
        backgroundColor: '#EAEAEA',
    },
});