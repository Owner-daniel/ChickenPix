package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.*;
import br.com.chiken_pix_back.chikenpix.exception.*;
import br.com.chiken_pix_back.chikenpix.model.*;
import br.com.chiken_pix_back.chikenpix.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;


import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class PixServiceComprehensiveTest {
    static class BancoFake extends Banco {
        ContaBancaria origem, destino;
        List<Transacao> salvas=new ArrayList<>();
        BancoFake(){super(null,null,null,null);}
        @Override public ContaBancaria getConta(String numero) {
            if(origem!=null && origem.getNumeroConta().equals(numero)) return origem;
            throw new IdNaoEncontradoException("conta inexistente");
        }
        @Override public ContaBancaria buscarConta(String chave) { return "chave-destino".equals(chave)?destino:null; }
        @Override public void addTransacao(Transacao t) { salvas.add(t); }
    }
    BancoFake banco;
    PixService service;
    @BeforeEach void setup(){
        banco=new BancoFake();
        Usuario u=new Usuario("Maria Silva","maria@email.com","12345678901","Senha@123",null,"85999998888");
        banco.origem=u.getConta(); banco.origem.creditar(new BigDecimal("1000"));
        Usuario d=new Usuario("Joao Silva","joao@email.com","12345678902","Senha@123",null,"85999997777");
        banco.destino=d.getConta();
        service=new PixService(banco, Mockito.mock(AtividadeService.class));
    }
    @Test void realizaPixERegistraTransacaoPendente() {
        Transacao t=service.realizarPix(banco.origem.getNumeroConta(),"chave-destino",new BigDecimal("10"),"Senha@123");
        assertEquals(StatusTransacao.PENDENTE,t.getStatus()); assertEquals(1,banco.salvas.size());
    }
    @Test void realizaPixComLocalizacao() {
        Transacao t=service.realizarPix(banco.origem.getNumeroConta(),"chave-destino",BigDecimal.TEN,"Senha@123",-3.7,-38.5," Fortaleza ");
        assertAll(() -> assertEquals(-3.7,t.getLatitude()),() -> assertEquals(-38.5,t.getLongitude()),
                () -> assertEquals("Fortaleza",t.getLocalizacao()));
    }
    @Test void rejeitaValorNuloZeroENegativo() {
        assertAll(() -> assertThrows(ValorPixInvalidoException.class,() -> service.realizarPix(banco.origem.getNumeroConta(),"chave-destino",null,"Senha@123")),
                () -> assertThrows(ValorPixInvalidoException.class,() -> service.realizarPix(banco.origem.getNumeroConta(),"chave-destino",BigDecimal.ZERO,"Senha@123")),
                () -> assertThrows(ValorPixInvalidoException.class,() -> service.realizarPix(banco.origem.getNumeroConta(),"chave-destino",new BigDecimal("-1"),"Senha@123")));
        assertTrue(banco.salvas.isEmpty());
    }
    @Test void rejeitaChaveDestinoInexistente() {
        assertThrows(ChaveNaoEncontradaException.class,() -> service.realizarPix(banco.origem.getNumeroConta(),"inexistente",BigDecimal.ONE,"Senha@123"));
    }
    @Test void rejeitaPixParaMesmaConta() {
        banco.destino=banco.origem;
        assertThrows(IllegalArgumentException.class,() -> service.realizarPix(banco.origem.getNumeroConta(),"chave-destino",BigDecimal.ONE,"Senha@123"));
    }
    @Test void rejeitaSaldoInsuficiente() {
        assertThrows(SaldoInsuficienteException.class,() -> service.realizarPix(banco.origem.getNumeroConta(),"chave-destino",new BigDecimal("1000.01"),"Senha@123"));
        assertTrue(banco.salvas.isEmpty());
    }
    @Test void aceitaValorIgualAoSaldo() {
        Transacao t=service.realizarPix(banco.origem.getNumeroConta(),"chave-destino",new BigDecimal("1000"),"Senha@123");
        assertNotNull(t); assertEquals(1,banco.salvas.size());
    }
    @Test void agendaPixComDataFutura() {
        Transacao t=service.agendarPix(banco.origem.getNumeroConta(),"chave-destino",new BigDecimal("15"),"Senha@123",LocalDateTime.now().plusDays(1));
        assertEquals(StatusTransacao.AGENDADA,t.getStatus()); assertEquals(1,banco.salvas.size());
    }
    @Test void rejeitaAgendamentoComDataNulaOuPassada() {
        assertAll(() -> assertThrows(IllegalArgumentException.class,() -> service.agendarPix(banco.origem.getNumeroConta(),"chave-destino",BigDecimal.ONE,"Senha@123",null)),
                () -> assertThrows(IllegalArgumentException.class,() -> service.agendarPix(banco.origem.getNumeroConta(),"chave-destino",BigDecimal.ONE,"Senha@123",LocalDateTime.now().minusMinutes(1))));
    }
    @Test void agendamentoRejeitaValorInvalido() {
        assertAll(() -> assertThrows(ValorPixInvalidoException.class,() -> service.agendarPix(banco.origem.getNumeroConta(),"chave-destino",BigDecimal.ZERO,"Senha@123",LocalDateTime.now().plusDays(1))),
                () -> assertThrows(ValorPixInvalidoException.class,() -> service.agendarPix(banco.origem.getNumeroConta(),"chave-destino",null,"Senha@123",LocalDateTime.now().plusDays(1))));
    }
    @Test void agendamentoRejeitaChaveInexistente() {
        assertThrows(ChaveNaoEncontradaException.class,() -> service.agendarPix(banco.origem.getNumeroConta(),"nao-existe",BigDecimal.ONE,"Senha@123",LocalDateTime.now().plusDays(1)));
    }
    @Test void agendamentoValidaSenha() {
        assertThrows(SenhaPixIncorretaException.class,() -> service.agendarPix(banco.origem.getNumeroConta(),"chave-destino",BigDecimal.ONE,"errada",LocalDateTime.now().plusDays(1)));
    }
}
