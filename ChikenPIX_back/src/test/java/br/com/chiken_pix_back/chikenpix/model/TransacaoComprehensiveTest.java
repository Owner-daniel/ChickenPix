package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.*;
import br.com.chiken_pix_back.chikenpix.exception.StatusInvalidoException;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import static org.junit.jupiter.api.Assertions.*;

class TransacaoComprehensiveTest {
    private ContaBancaria origem(){return new ContaBancaria("111");}
    private ContaBancaria destino(){return new ContaBancaria("222");}
    private Transacao pendente(){return new Transacao(origem(),destino(),new BigDecimal("10.00"),TipoTransacao.PIX_ENVIADO);}

    @Test void criaTransacaoPendenteComIdEData() {
        Transacao t=pendente();
        assertAll(() -> assertNotNull(t.getId()), () -> assertFalse(t.getId().isBlank()),
                () -> assertEquals(StatusTransacao.PENDENTE,t.getStatus()),
                () -> assertEquals(TipoTransacao.PIX_ENVIADO,t.getTipo()),
                () -> assertEquals(new BigDecimal("10.00"),t.getValor()),
                () -> assertNotNull(t.getDataHora()));
    }

    @Test void idsSaoUnicos() { assertNotEquals(pendente().getId(),pendente().getId()); }

    @Test void agendaTransacao() {
        LocalDateTime data=LocalDateTime.now().plusDays(1);
        Transacao t=Transacao.agendada(origem(),destino(),new BigDecimal("4"),data);
        assertEquals(StatusTransacao.AGENDADA,t.getStatus());
        assertEquals(data,t.getDataAgendamento());
        assertEquals(data,t.getDataExibicao());
    }

    @Test void dataExibicaoUsaDataHoraQuandoNaoAgendada() {
        Transacao t=pendente(); assertEquals(t.getDataHora(),t.getDataExibicao());
    }

    @Test void concluiTransacaoPendente() { Transacao t=pendente(); t.concluir(); assertEquals(StatusTransacao.CONCLUIDA,t.getStatus()); }

    @Test void concluiTransacaoAgendada() {
        Transacao t=Transacao.agendada(origem(),destino(),BigDecimal.ONE,LocalDateTime.now().plusDays(1));
        t.concluir(); assertEquals(StatusTransacao.CONCLUIDA,t.getStatus());
    }

    @Test void naoConcluiTransacaoCancelada() {
        Transacao t=pendente(); t.cancelar();
        assertThrows(StatusInvalidoException.class,t::concluir);
    }

    @Test void cancelaPendenteEAgendada() {
        Transacao a=pendente(); a.cancelar();
        Transacao b=Transacao.agendada(origem(),destino(),BigDecimal.ONE,LocalDateTime.now().plusDays(1)); b.cancelar();
        assertAll(() -> assertEquals(StatusTransacao.CANCELADA,a.getStatus()),
                () -> assertEquals(StatusTransacao.CANCELADA,b.getStatus()));
    }

    @Test void naoCancelaConcluida() {
        Transacao t=pendente(); t.concluir();
        assertThrows(StatusInvalidoException.class,t::cancelar);
    }

    @Test void iniciaExecucaoDeAgendada() {
        Transacao t=Transacao.agendada(origem(),destino(),BigDecimal.ONE,LocalDateTime.now().plusDays(1));
        t.iniciarExecucao(); assertEquals(StatusTransacao.PENDENTE,t.getStatus());
    }

    @Test void naoIniciaExecucaoDePendente() { assertThrows(StatusInvalidoException.class,pendente()::iniciarExecucao); }

    @Test void marcaPendenteComoFalhada() {
        Transacao t=pendente(); t.falhar(); assertEquals(StatusTransacao.FALHADA,t.getStatus());
    }

    @Test void naoMarcaConcluidaComoFalhada() {
        Transacao t=pendente(); t.concluir();
        assertThrows(StatusInvalidoException.class,t::falhar);
    }

    @Test void estornaPixConcluido() {
        Transacao t=pendente(); t.concluir(); t.estornar();
        assertEquals(StatusTransacao.ESTORNADA,t.getStatus());
    }

    @Test void naoEstornaTransacaoPendente() { assertThrows(StatusInvalidoException.class,pendente()::estornar); }

    @Test void naoEstornaDepositoNemEstorno() {
        for(TipoTransacao tipo : new TipoTransacao[]{TipoTransacao.DEPOSITO,TipoTransacao.ESTORNO}) {
            Transacao t=new Transacao(origem(),destino(),BigDecimal.ONE,tipo); t.concluir();
            assertThrows(StatusInvalidoException.class,t::estornar);
        }
    }

    @Test void registraLocalizacaoValidaEAplicaTrim() {
        Transacao t=pendente(); t.registrarLocalizacao(-3.7,-38.5," Fortaleza ");
        assertAll(() -> assertEquals(-3.7,t.getLatitude()),() -> assertEquals(-38.5,t.getLongitude()),
                () -> assertEquals("Fortaleza",t.getLocalizacao()));
    }

    @Test void localizacaoVaziaViraNula() {
        Transacao t=pendente(); t.registrarLocalizacao(null,null,"  ");
        assertNull(t.getLocalizacao());
    }

    @Test void rejeitaLatitudeForaDoIntervalo() {
        assertAll(() -> assertThrows(IllegalArgumentException.class,() -> pendente().registrarLocalizacao(-90.01,0.0,null)),
                () -> assertThrows(IllegalArgumentException.class,() -> pendente().registrarLocalizacao(90.01,0.0,null)));
    }

    @Test void aceitaLimitesDeLatitude() {
        assertDoesNotThrow(() -> pendente().registrarLocalizacao(-90.0,0.0,null));
        assertDoesNotThrow(() -> pendente().registrarLocalizacao(90.0,0.0,null));
    }

    @Test void rejeitaLongitudeForaDoIntervalo() {
        assertAll(() -> assertThrows(IllegalArgumentException.class,() -> pendente().registrarLocalizacao(0.0,-180.01,null)),
                () -> assertThrows(IllegalArgumentException.class,() -> pendente().registrarLocalizacao(0.0,180.01,null)));
    }
}
