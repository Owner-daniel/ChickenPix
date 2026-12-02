package br.com.chiken_pix_back.chikenpix;

import br.com.chiken_pix_back.chikenpix.DTO.FrontIntegrationDTOs;
import br.com.chiken_pix_back.chikenpix.enumerations.*;
import br.com.chiken_pix_back.chikenpix.model.*;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;

class DTOsComprehensiveTest {
    @Test void converteContaParaResponse() {
        ContaBancaria c=new ContaBancaria("123"); c.creditar(new BigDecimal("99.90"));
        var dto=FrontIntegrationDTOs.ContaResponse.from(c);
        assertAll(() -> assertEquals("123",dto.numeroConta()),() -> assertEquals("0001001",dto.numeroAgencia()),
                () -> assertEquals("ChikenPIX",dto.nomeBanco()),() -> assertEquals(new BigDecimal("99.90"),dto.saldo()),
                () -> assertEquals(StatusConta.ATIVA,dto.status()));
    }
    @Test void converteUsuarioSemContaNula() {
        Usuario u=new Usuario("Maria Silva","maria@email.com","12345678901","Senha@123",null,"85999998888");
        var dto=FrontIntegrationDTOs.UsuarioLoginResponse.from(u);
        assertEquals(u.getId(),dto.id()); assertEquals(u.getConta().getNumeroConta(),dto.conta().numeroConta());
    }
    @Test void converteChavePix() {
        ContaBancaria c=new ContaBancaria("123"); ChavePix chave=c.addChavePix(TipoChavePix.EMAIL,"a@b.com");
        var dto=FrontIntegrationDTOs.ChavePixResponse.from(chave);
        assertAll(() -> assertEquals(TipoChavePix.EMAIL,dto.tipo()),() -> assertEquals("a@b.com",dto.chave()),
                () -> assertEquals(StatusChavePix.ATIVA,dto.status()));
    }
    @Test void convertePixResponseComDadosDeLocalizacao() {
        ContaBancaria a=new ContaBancaria("1"),b=new ContaBancaria("2");
        Transacao t=new Transacao(a,b,new BigDecimal("12.50"),TipoTransacao.PIX_ENVIADO);
        t.registrarLocalizacao(-3.0,-38.0,"Fortaleza");
        var dto=FrontIntegrationDTOs.PixResponse.from(t);
        assertAll(() -> assertEquals(t.getId(),dto.transacaoId()),() -> assertEquals("PENDENTE",dto.status()),
                () -> assertEquals(new BigDecimal("12.50"),dto.valor()),() -> assertEquals(-3.0,dto.latitude()),
                () -> assertEquals(-38.0,dto.longitude()),() -> assertEquals("Fortaleza",dto.localizacao()));
    }
    @Test void converteNotificacaoComoEnviada() {
        Usuario u1=new Usuario("Maria Silva","maria@email.com","12345678901","Senha@123",null,"85999998888");
        Usuario u2=new Usuario("Joao Silva","joao@email.com","12345678902","Senha@123",null,"85999997777");
        Transacao t=new Transacao(u1.getConta(),u2.getConta(),BigDecimal.TEN,TipoTransacao.PIX_ENVIADO);
        var dto=FrontIntegrationDTOs.NotificacaoTransacaoResponse.from(t,u1.getConta().getNumeroConta());
        assertEquals("ENVIADO",dto.direcao()); assertEquals("Joao Silva",dto.contraparteNome());
        assertEquals(u2.getConta().getNumeroConta(),dto.contraparteConta());
    }
    @Test void converteNotificacaoComoRecebida() {
        Usuario u1=new Usuario("Maria Silva","maria@email.com","12345678901","Senha@123",null,"85999998888");
        Usuario u2=new Usuario("Joao Silva","joao@email.com","12345678902","Senha@123",null,"85999997777");
        Transacao t=new Transacao(u1.getConta(),u2.getConta(),BigDecimal.TEN,TipoTransacao.PIX_ENVIADO);
        var dto=FrontIntegrationDTOs.NotificacaoTransacaoResponse.from(t,u2.getConta().getNumeroConta());
        assertEquals("RECEBIDO",dto.direcao()); assertEquals("Maria Silva",dto.contraparteNome());
    }
}
