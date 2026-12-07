import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import TelaFluxo from '../../src/components/telaFluxo';
import CampoTexto from '../../src/components/campoTexto';
import LinkVerde from '../../src/components/linkVerde';
import { adminService } from '../../src/services/adminService';
import { useSessao } from '../../src/context/SessaoContext';
import { validarEmail } from '../../src/utils/validacoes';

export default function LoginAdmin() {
    const router = useRouter();
    const { iniciarSessao } = useSessao();

    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [erroEmail, setErroEmail] = useState('');
    const [erroSenha, setErroSenha] = useState('');
    const [carregando, setCarregando] = useState(false);

    async function entrar() {
        if (carregando) return;

        const emailLimpo = email.trim();
        const msgEmail = validarEmail(emailLimpo);
        if (msgEmail) {
            setErroEmail(msgEmail);
            return;
        }
        if (!senha) {
            setErroSenha('Digite sua senha.');
            return;
        }

        setCarregando(true);
        try {
            const admin = await adminService.loginAdmin(emailLimpo, senha);
            iniciarSessao(admin);
            setSenha('');
            router.replace('/admin/home');
        } catch (error) {
            const msg = error?.status === 403
                ? 'Esta conta não tem acesso administrativo.'
                : error?.message || 'Não foi possível entrar.';
            Alert.alert('Falha no login', msg);
        } finally {
            setCarregando(false);
        }
    }

    return (
        <TelaFluxo
            titulo={'Área administrativa\nAcesso restrito'}
            onAvancar={entrar}
            carregando={carregando}
        >
            <CampoTexto
                placeholder="E-mail do administrador"
                value={email}
                onChangeText={(texto) => {
                    setErroEmail('');
                    setEmail(texto);
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                erro={erroEmail}
            />

            <CampoTexto
                placeholder="Senha"
                value={senha}
                onChangeText={(texto) => {
                    setErroSenha('');
                    setSenha(texto);
                }}
                secureTextEntry
                erro={erroSenha}
            />

            <LinkVerde
                texto="Voltar ao login de cliente"
                onPress={() => router.replace('/login')}
            />

            {/*<LinkVerde*/}
            {/*    texto="Cadastrar novo administrador"*/}
            {/*    onPress={() => router.push('/admin/cadastrar')}*/}
            {/*/>*/}
        </TelaFluxo>
    );
}