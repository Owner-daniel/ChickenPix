package br.com.chiken_pix_back.chikenpix.model;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class UsuarioValidationComprehensiveTest {
    @Test void criaUsuarioEContaAssociada() {
        Usuario u=new Usuario("Maria da Silva","maria@email.com","12345678901","Senha@123",null,"85999998888");
        assertAll(() -> assertNotNull(u.getId()),() -> assertNotNull(u.getConta()),
                () -> assertSame(u,u.getConta().getUsuario()),() -> assertEquals("Maria da Silva",u.getNome()));
    }
    @Test void senhaValida() { assertDoesNotThrow(() -> Usuario.validarSenha("Senha@123")); }
    @Test void rejeitaSenhaNulaVaziaOuFraca() {
        assertAll(() -> assertThrows(RuntimeException.class,() -> Usuario.validarSenha(null)),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarSenha("")),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarSenha("senha123")),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarSenha("SENHA@123")),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarSenha("Senha1234")));
    }
    @Test void validaEmail() { assertDoesNotThrow(() -> Usuario.validarEmail("nome.sobrenome+1@email.com")); }
    @Test void rejeitaEmailInvalido() {
        assertAll(() -> assertThrows(RuntimeException.class,() -> Usuario.validarEmail(null)),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarEmail(" ")),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarEmail("email-sem-arroba")));
    }
    @Test void validaNomeComAcentos() { assertDoesNotThrow(() -> Usuario.validarNome("João da Silva")); }
    @Test void rejeitaNomeCurtoOuComNumeros() {
        assertAll(() -> assertThrows(RuntimeException.class,() -> Usuario.validarNome("Jo")),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarNome("Joao123")),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarNome(" ")));
    }
    @Test void cpfPodeSerNuloOuVazio() {
        assertAll(() -> assertDoesNotThrow(() -> Usuario.validarCPF(null)),
                () -> assertDoesNotThrow(() -> Usuario.validarCPF(" ")));
    }
    @Test void validaCpfNosFormatosAceitos() {
        assertAll(() -> assertDoesNotThrow(() -> Usuario.validarCPF("12345678901")),
                () -> assertDoesNotThrow(() -> Usuario.validarCPF("123.456.789-01")));
    }
    @Test void rejeitaCpfMalFormatado() { assertThrows(RuntimeException.class,() -> Usuario.validarCPF("123")); }
    @Test void validaCnpjNosFormatosAceitos() {
        assertAll(() -> assertDoesNotThrow(() -> Usuario.validarCNPJ("12345678000199")),
                () -> assertDoesNotThrow(() -> Usuario.validarCNPJ("12.345.678/0001-99")));
    }
    @Test void rejeitaCnpjMalFormatado() { assertThrows(RuntimeException.class,() -> Usuario.validarCNPJ("12345")); }
    @Test void validaTelefoneNosFormatosAceitos() {
        assertAll(() -> assertDoesNotThrow(() -> Usuario.validarTelefone("85999998888")),
                () -> assertDoesNotThrow(() -> Usuario.validarTelefone("(85) 99999-8888")),
                () -> assertDoesNotThrow(() -> Usuario.validarTelefone("8533334444")));
    }
    @Test void rejeitaTelefoneInvalido() {
        assertAll(() -> assertThrows(RuntimeException.class,() -> Usuario.validarTelefone(null)),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarTelefone("123")),
                () -> assertThrows(RuntimeException.class,() -> Usuario.validarTelefone("abcdefghij")));
    }
    @Test void atualizaNomeEmailESenhaValidos() {
        Usuario u=new Usuario("Maria da Silva","maria@email.com","12345678901","Senha@123",null,"85999998888");
        u.atualizarNome("Joana Souza"); u.atualizarEmail("joana@email.com"); u.atualizarSenha("Outra@123");
        assertAll(() -> assertEquals("Joana Souza",u.getNome()),() -> assertEquals("joana@email.com",u.getEmail()),
                () -> assertEquals("Outra@123",u.getSenha()));
    }
    @Test void atualizacaoNulaOuVaziaNaoAlteraCampos() {
        Usuario u=new Usuario("Maria da Silva","maria@email.com","12345678901","Senha@123",null,"85999998888");
        u.atualizarNome(" "); u.atualizarEmail(null); u.atualizarSenha("");
        assertAll(() -> assertEquals("Maria da Silva",u.getNome()),() -> assertEquals("maria@email.com",u.getEmail()),
                () -> assertEquals("Senha@123",u.getSenha()));
    }
    @Test void atualizacaoInvalidaFalhaSemAlterarNome() {
        Usuario u=new Usuario("Maria da Silva","maria@email.com","12345678901","Senha@123",null,"85999998888");
        assertThrows(RuntimeException.class,() -> u.atualizarNome("X1"));
        assertEquals("Maria da Silva",u.getNome());
    }
}
