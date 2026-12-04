package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusTransacao;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoChavePix;
import br.com.chiken_pix_back.chikenpix.exception.ChaveNaoEncontradaException;
import br.com.chiken_pix_back.chikenpix.exception.IdNaoEncontradoException;
import br.com.chiken_pix_back.chikenpix.exception.SaldoInsuficienteException;
import br.com.chiken_pix_back.chikenpix.exception.ValorPixInvalidoException;
import br.com.chiken_pix_back.chikenpix.model.Banco;
import br.com.chiken_pix_back.chikenpix.model.ChavePix;
import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.model.Transacao;
import br.com.chiken_pix_back.chikenpix.model.Usuario;
import br.com.chiken_pix_back.chikenpix.repository.ChavePixRepository;
import br.com.chiken_pix_back.chikenpix.repository.ContaBancariaRepository;
import br.com.chiken_pix_back.chikenpix.repository.TransacaoRepository;
import br.com.chiken_pix_back.chikenpix.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PixServiceTest {

    private Banco banco;
    private PixService pixService;
    private ContaBancariaRepository contas;
    private ChavePixRepository chaves;
    private TransacaoRepository transacoes;

    private Usuario usuarioOrigem;
    private Usuario usuarioDestino;

    @BeforeEach
    void setUp() {
        UserRepository usuarios = mock(UserRepository.class);
        contas = mock(ContaBancariaRepository.class);
        chaves = mock(ChavePixRepository.class);
        transacoes = mock(TransacaoRepository.class);

        banco = new Banco(usuarios, contas, chaves, transacoes);
        pixService = new PixService(banco, mock(AtividadeService.class));

        usuarioOrigem = criarUsuario("Origem", "origem@email.com", "11111111111");
        usuarioDestino = criarUsuario("Destino", "destino@email.com", "22222222222");

        usuarioOrigem.getConta().creditar(new BigDecimal("100.00"));
        usuarioDestino.getConta().addChavePix(TipoChavePix.EMAIL, "destino@email.com");

        when(contas.findById(usuarioOrigem.getConta().getNumeroConta()))
                .thenReturn(Optional.of(usuarioOrigem.getConta()));
        when(contas.findById(usuarioDestino.getConta().getNumeroConta()))
                .thenReturn(Optional.of(usuarioDestino.getConta()));

        ChavePix chaveDestino = usuarioDestino.getConta().buscarChavePix(TipoChavePix.EMAIL);
        when(chaves.findByChave("destino@email.com")).thenReturn(Optional.of(chaveDestino));
    }

    private Usuario criarUsuario(String nome, String email, String cpf) {
        return new Usuario(nome, email, cpf, "SenhaForte@123", null, "82976099776");
    }

    @Test
    @DisplayName("Deve criar uma transação Pix pendente quando os dados são válidos")
    void deveRealizarPixComSucesso() {
        Transacao resultado = pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "destino@email.com",
                new BigDecimal("40.00"), "SenhaForte@123");

        assertThat(resultado).isNotNull();
        assertThat(resultado.getOrigem()).isSameAs(usuarioOrigem.getConta());
        assertThat(resultado.getDestino()).isSameAs(usuarioDestino.getConta());
        assertThat(resultado.getValor()).isEqualByComparingTo("40.00");
        assertThat(resultado.getStatus()).isEqualTo(StatusTransacao.PENDENTE);
        verify(transacoes).save(resultado);
    }

    @Test
    @DisplayName("Deve rejeitar valor nulo")
    void naoDeveRealizarPixComValorNulo() {
        assertThatThrownBy(() -> pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "destino@email.com", null, "SenhaForte@123"))
                .isInstanceOf(ValorPixInvalidoException.class);
        verify(transacoes, never()).save(any(Transacao.class));
    }

    @Test
    @DisplayName("Deve rejeitar valor zero")
    void naoDeveRealizarPixComValorZero() {
        assertThatThrownBy(() -> pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "destino@email.com",
                BigDecimal.ZERO, "SenhaForte@123"))
                .isInstanceOf(ValorPixInvalidoException.class);
        verify(transacoes, never()).save(any(Transacao.class));
    }

    @Test
    @DisplayName("Deve rejeitar valor negativo")
    void naoDeveRealizarPixComValorNegativo() {
        assertThatThrownBy(() -> pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "destino@email.com",
                new BigDecimal("-1.00"), "SenhaForte@123"))
                .isInstanceOf(ValorPixInvalidoException.class);
        verify(transacoes, never()).save(any(Transacao.class));
    }

    @Test
    @DisplayName("Deve rejeitar chave Pix inexistente")
    void naoDeveRealizarPixComChaveNaoEncontrada() {
        assertThatThrownBy(() -> pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "inexistente@email.com",
                new BigDecimal("10.00"), "SenhaForte@123"))
                .isInstanceOf(ChaveNaoEncontradaException.class);
        verify(transacoes, never()).save(any(Transacao.class));
    }

    @Test
    @DisplayName("Deve rejeitar Pix quando a conta não possui saldo suficiente")
    void naoDeveRealizarPixComSaldoInsuficiente() {
        assertThatThrownBy(() -> pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "destino@email.com",
                new BigDecimal("101.00"), "SenhaForte@123"))
                .isInstanceOf(SaldoInsuficienteException.class);
        verify(transacoes, never()).save(any(Transacao.class));
    }

    @Test
    @DisplayName("Deve rejeitar Pix para a própria conta")
    void naoDeveRealizarPixParaPropriaConta() {
        usuarioOrigem.getConta().addChavePix(TipoChavePix.EMAIL, "origem@email.com");
        ChavePix chaveOrigem = usuarioOrigem.getConta().buscarChavePix(TipoChavePix.EMAIL);
        when(chaves.findByChave("origem@email.com")).thenReturn(Optional.of(chaveOrigem));

        assertThatThrownBy(() -> pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "origem@email.com",
                new BigDecimal("10.00"), "SenhaForte@123"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Error: Não é possível enviar Pix para a própria conta.");
        verify(transacoes, never()).save(any(Transacao.class));
    }

    @Test
    @DisplayName("Deve rejeitar operação quando a conta de origem não existe")
    void naoDeveRealizarPixComContaOrigemInexistente() {
        when(contas.findById("conta-inexistente")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> pixService.realizarPix(
                "conta-inexistente", "destino@email.com", new BigDecimal("10.00"), "SenhaForte@123"))
                .isInstanceOf(IdNaoEncontradoException.class);
        verify(transacoes, never()).save(any(Transacao.class));
    }

    @Test
    @DisplayName("Deve registrar os dados de localização na transação")
    void deveRegistrarLocalizacaoDaTransacao() {
        Transacao resultado = pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "destino@email.com",
                new BigDecimal("10.00"), "SenhaForte@123", -4.97, -39.02, "Quixadá");

        assertThat(resultado.getLatitude()).isEqualTo(-4.97);
        assertThat(resultado.getLongitude()).isEqualTo(-39.02);
        assertThat(resultado.getLocalizacao()).isEqualTo("Quixadá");
    }

    @Test
    @DisplayName("Deve rejeitar latitude fora do intervalo permitido")
    void naoDeveAceitarLatitudeInvalida() {
        assertThatThrownBy(() -> pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "destino@email.com",
                new BigDecimal("10.00"), "SenhaForte@123", 91.0, 0.0, "Local"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Latitude inválida");
    }

    @Test
    @DisplayName("Deve rejeitar longitude fora do intervalo permitido")
    void naoDeveAceitarLongitudeInvalida() {
        assertThatThrownBy(() -> pixService.realizarPix(
                usuarioOrigem.getConta().getNumeroConta(), "destino@email.com",
                new BigDecimal("10.00"), "SenhaForte@123", 0.0, 181.0, "Local"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Longitude inválida");
    }
}
