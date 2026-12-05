import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, Alert, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import AdminLayout, { useAdmin, Botao, estilo, COR } from '../../src/components/adminLayout';
import { adminService } from '../../src/services/adminService';
import { validarEmail } from '../../src/utils/validacoes';

const VAZIO = { nome: '', email: '', cpf: '', telefone: '', senha: '' };

export default function CadastrarAdmin() {
    const router = useRouter();
    const admin = useAdmin();
    const [dados, setDados] = useState(VAZIO);
    const [carregando, setCarregando] = useState(false);

    if (!admin) return null;

    function alterar(campo, valor) {
        setDados((d) => ({ ...d, [campo]: valor }));
    }

    async function salvar() {
        if (carregando) return;

        const nome = dados.nome.trim();
        const email = dados.email.trim();
        const cpf = dados.cpf.replace(/\D/g, '');
        const telefone = dados.telefone.replace(/\D/g, '');

        if (nome.length < 3) return Alert.alert('Atenção', 'Informe o nome completo.');
        const erroEmail = validarEmail(email);
        if (erroEmail) return Alert.alert('Atenção', erroEmail);
        if (cpf.length !== 11) return Alert.alert('Atenção', 'O CPF precisa ter 11 dígitos.');
        if (telefone.length < 10) return Alert.alert('Atenção', 'Informe um telefone com DDD.');
        if (!dados.senha) return Alert.alert('Atenção', 'Informe a senha.');

        setCarregando(true);
        try {
            const novo = await adminService.cadastrarAdmin(admin.id, {
                nome,
                email,
                cpf,
                cnpj: null,
                senha: dados.senha,
                telefone,
            });
            Alert.alert('Administrador cadastrado', `${novo.nome} já pode entrar pela área administrativa.`);
            setDados(VAZIO);
            router.back();
        } catch (e) {
            Alert.alert('Erro', e.message);
        } finally {
            setCarregando(false);
        }
    }

    return (
        <AdminLayout titulo="Cadastrar administrador">
            <ScrollView contentContainerStyle={styles.form}>
                <Text style={estilo.rotulo}>Nome completo</Text>
                <TextInput
                    style={estilo.input}
                    value={dados.nome}
                    onChangeText={(t) => alterar('nome', t)}
                    placeholder="Nome do administrador"
                />

                <Text style={estilo.rotulo}>E-mail</Text>
                <TextInput
                    style={estilo.input}
                    value={dados.email}
                    onChangeText={(t) => alterar('email', t)}
                    placeholder="admin@exemplo.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                />

                <Text style={estilo.rotulo}>CPF</Text>
                <TextInput
                    style={estilo.input}
                    value={dados.cpf}
                    onChangeText={(t) => alterar('cpf', t)}
                    placeholder="Somente números"
                    keyboardType="numeric"
                    maxLength={14}
                />

                <Text style={estilo.rotulo}>Telefone</Text>
                <TextInput
                    style={estilo.input}
                    value={dados.telefone}
                    onChangeText={(t) => alterar('telefone', t)}
                    placeholder="11987654321"
                    keyboardType="phone-pad"
                />

                <Text style={estilo.rotulo}>Senha</Text>
                <TextInput
                    style={estilo.input}
                    value={dados.senha}
                    onChangeText={(t) => alterar('senha', t)}
                    placeholder="Mín. 8 caracteres"
                    secureTextEntry
                />
                <Text style={styles.dica}>
                    Use maiúscula, minúscula, número e símbolo (@#$%^&+=!).
                </Text>

                <View style={styles.acao}>
                    <Botao
                        texto={carregando ? 'Cadastrando...' : 'Cadastrar administrador'}
                        onPress={salvar}
                    />
                </View>
            </ScrollView>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    form: { paddingBottom: 40 },
    dica: { fontSize: 12, color: COR.cinza, marginBottom: 8 },
    acao: { marginTop: 16 },
});