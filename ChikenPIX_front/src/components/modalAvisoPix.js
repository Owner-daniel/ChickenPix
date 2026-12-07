import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * Identifica se o erro devolvido pelo back significa que o Pix não pôde ser
 * enviado por causa de chave suspensa ou conta bloqueada/desativada.
 * Retorna { titulo, mensagem } ou null se for outro tipo de erro.
 */
export function identificarBloqueioPix(err) {
    const texto = String(err?.message || '');

    if (/chave.*suspensa|suspensa/i.test(texto)) {
        return {
            titulo: 'Chave Pix suspensa',
            mensagem:
                'Não foi possível enviar o Pix porque a chave informada está suspensa. ' +
                'Confirme a chave com o destinatário ou tente novamente mais tarde.',
        };
    }

    if (/bloquead/i.test(texto)) {
        return {
            titulo: 'Conta bloqueada',
            mensagem:
                'Não foi possível enviar o Pix porque a conta está bloqueada por suspeita de fraude.',
        };
    }

    if (/desativad/i.test(texto)) {
        return {
            titulo: 'Conta desativada',
            mensagem: 'Não foi possível enviar o Pix porque a conta está desativada.',
        };
    }

    return null;
}

export default function ModalAvisoPix({ visible, titulo, mensagem, onClose }) {
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <View style={styles.card}>
                    <View style={styles.icone}>
                        <Ionicons name="alert-circle-outline" size={42} color="#D32F2F" />
                    </View>
                    <Text style={styles.titulo}>{titulo}</Text>
                    <Text style={styles.mensagem}>{mensagem}</Text>
                    <TouchableOpacity style={styles.btnOk} onPress={onClose} activeOpacity={0.85}>
                        <Text style={styles.btnOkTexto}>Entendi</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        paddingVertical: 28,
        paddingHorizontal: 24,
        alignItems: 'center',
    },
    icone: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#FDECEA',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    titulo: { fontSize: 20, fontWeight: 'bold', color: '#000000', marginBottom: 8, textAlign: 'center' },
    mensagem: { fontSize: 14, color: '#555555', textAlign: 'center', marginBottom: 24, lineHeight: 20 },
    btnOk: {
        alignSelf: 'stretch',
        backgroundColor: '#00A88F',
        paddingVertical: 12,
        borderRadius: 24,
        alignItems: 'center',
    },
    btnOkTexto: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
});
