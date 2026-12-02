package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusConta;
import br.com.chiken_pix_back.chikenpix.enumerations.StatusChavePix;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoChavePix;
import br.com.chiken_pix_back.chikenpix.exception.*;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;

class ContaBancariaComprehensiveTest {
    private ContaBancaria conta() { return new ContaBancaria("123456-7"); }
    private BigDecimal bd(String v) { return new BigDecimal(v); }

    @Test void iniciaComDadosPadrao() {
        ContaBancaria c = conta();
        assertAll(() -> assertEquals("0001001", c.getNumeroAgencia()),
                () -> assertEquals("ChikenPIX", c.getNomeBanco()),
                () -> assertEquals(BigDecimal.ZERO, c.getSaldo()),
                () -> assertEquals(StatusConta.ATIVA, c.getStatus()),
                () -> assertEquals(bd("5000.00"), c.getLimiteDiario()));
    }

    @Test void creditaValorNaConta() {
        ContaBancaria c=conta(); c.creditar(bd("150.75"));
        assertEquals(bd("150.75"), c.getSaldo());
    }

    @Test void debitaValorQuandoHaSaldo() {
        ContaBancaria c=conta(); c.creditar(bd("200")); c.debitar(bd("75"));
        assertEquals(bd("125"), c.getSaldo());
    }

    @Test void naoPermiteDebitarAcimaDoSaldo() {
        ContaBancaria c=conta(); c.creditar(bd("20"));
        assertThrows(SaldoInsuficienteException.class, () -> c.debitar(bd("20.01")));
        assertEquals(bd("20"), c.getSaldo());
    }

    @Test void naoPermiteDebitarContaDesativada() {
        ContaBancaria c=conta(); c.encerrarConta();
        assertThrows(ContaDesativadaException.class, () -> c.debitar(bd("1")));
    }

    @Test void naoPermiteCreditarContaDesativada() {
        ContaBancaria c=conta(); c.encerrarConta();
        assertThrows(ContaDesativadaException.class, () -> c.creditar(bd("1")));
    }

    @Test void naoPermiteMovimentarContaBloqueada() {
        ContaBancaria c=conta(); c.bloquearPorSuspeitaDeFraude();
        assertAll(() -> assertThrows(ContaBloqueadaSuspeitaFraudeException.class, () -> c.debitar(bd("1"))),
                () -> assertThrows(ContaBloqueadaSuspeitaFraudeException.class, () -> c.creditar(bd("1"))));
    }

    @Test void encerraContaComSaldoZero() {
        ContaBancaria c=conta(); c.encerrarConta();
        assertEquals(StatusConta.DESATIVADA,c.getStatus());
    }

    @Test void naoEncerraContaComSaldo() {
        ContaBancaria c=conta(); c.creditar(bd("0.01"));
        assertThrows(SaldoNaoZeradoException.class,c::encerrarConta);
        assertEquals(StatusConta.ATIVA,c.getStatus());
    }

    @Test void aceitaLimitesMinimoEMaximo() {
        ContaBancaria c=conta();
        assertAll(() -> assertDoesNotThrow(() -> c.alterarLimiteDiario(ContaBancaria.LIMITE_MINIMO)),
                () -> assertDoesNotThrow(() -> c.alterarLimiteDiario(ContaBancaria.LIMITE_MAXIMO)));
    }

    @Test void rejeitaLimiteNuloAbaixoAcima() {
        ContaBancaria c=conta();
        assertAll(() -> assertThrows(IllegalArgumentException.class,() -> c.alterarLimiteDiario(null)),
                () -> assertThrows(IllegalArgumentException.class,() -> c.alterarLimiteDiario(bd("99.99"))),
                () -> assertThrows(IllegalArgumentException.class,() -> c.alterarLimiteDiario(bd("50000.01"))));
    }

    @Test void acumulaUsoDoLimiteDiario() {
        ContaBancaria c=conta(); c.registrarUsoLimiteDiario(bd("1000")); c.registrarUsoLimiteDiario(bd("250"));
        assertEquals(bd("1250"),c.getUsadoHoje());
    }

    @Test void rejeitaUsoQueUltrapassaLimite() {
        ContaBancaria c=conta(); c.registrarUsoLimiteDiario(bd("4999"));
        assertThrows(IllegalArgumentException.class,() -> c.registrarUsoLimiteDiario(bd("1.01")));
        assertEquals(bd("4999"),c.getUsadoHoje());
    }

    @Test void cadastraChaveEmailNormalizada() {
        ContaBancaria c=conta(); ChavePix chave=c.addChavePix(TipoChavePix.EMAIL,"  TESTE@EMAIL.COM ");
        assertEquals("teste@email.com",chave.getChave());
        assertEquals(StatusChavePix.ATIVA,chave.getStatus());
        assertSame(c,chave.getContaBancaria());
    }

    @Test void naoPermiteDuasChavesDoMesmoTipo() {
        ContaBancaria c=conta(); c.addChavePix(TipoChavePix.EMAIL,"a@b.com");
        assertThrows(ChavePixJaCadastradaException.class,() -> c.addChavePix(TipoChavePix.EMAIL,"b@b.com"));
    }

    @Test void geraChaveAleatoriaUnica() {
        ContaBancaria c=conta(); ChavePix a=c.gerarChaveAleatoria();
        assertNotNull(a.getChave()); assertEquals(36,a.getChave().length());
        assertThrows(ChavePixJaCadastradaException.class,c::gerarChaveAleatoria);
    }

    @Test void removerChaveRetornaEExclui() {
        ContaBancaria c=conta(); c.addChavePix(TipoChavePix.EMAIL,"a@b.com");
        ChavePix removida=c.rmChavePix(TipoChavePix.EMAIL);
        assertEquals("a@b.com",removida.getChave());
        assertNull(c.buscarChavePix(TipoChavePix.EMAIL));
    }

    @Test void removerChaveInexistenteFalha() {
        assertThrows(ChaveNaoEncontradaException.class,() -> conta().rmChavePix(TipoChavePix.CPF));
    }

    @Test void bloqueioPorFraudeEImediato() {
        ContaBancaria c=conta(); c.bloquearPorSuspeitaDeFraude();
        assertEquals(StatusConta.BLOQUEADA_FRAUDE,c.getStatus());
    }

    @Test void naoDesbloqueiaContaQueNaoEstaBloqueada() {
        assertThrows(ContaNaoBloqueadaException.class,() -> conta().desbloquear());
    }

    @Test void desbloqueiaContaESenhaEReativaChaves() {
        ContaBancaria c=conta(); ChavePix k=c.addChavePix(TipoChavePix.EMAIL,"a@b.com");
        k.suspenderChave(); c.bloquearPorSuspeitaDeFraude(); c.desbloquear();
        assertAll(() -> assertEquals(StatusConta.ATIVA,c.getStatus()),
                () -> assertEquals(StatusChavePix.ATIVA,k.getStatus()),
                () -> assertEquals(0,c.getErrosSenha()));
    }
}
