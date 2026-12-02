package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class NotificacaoComprehensiveTest {
    private Notificacao nova(){return new Notificacao("tx-1",CanalNotificacao.EMAIL,"a@email.com","Pix enviado");}
    @Test void iniciaPendenteSemTentativas() {
        Notificacao n=nova();
        assertAll(() -> assertNotNull(n.getId()),() -> assertEquals("tx-1",n.getTransacaoId()),
                () -> assertEquals(StatusNotificacao.PENDENTE,n.getStatus()),
                () -> assertEquals(0,n.getTentativas()),() -> assertNotNull(n.getCriadaEm()),
                () -> assertNull(n.getUltimaTentativa()));
    }
    @Test void registraEnvioComSucesso() {
        Notificacao n=nova(); n.registrarEnvio();
        assertAll(() -> assertEquals(StatusNotificacao.ENVIADA,n.getStatus()),
                () -> assertEquals(1,n.getTentativas()),() -> assertNotNull(n.getUltimaTentativa()),
                () -> assertNull(n.getErro()));
    }
    @Test void envioLimpaErroAnterior() {
        Notificacao n=nova(); n.registrarFalha("timeout",3); n.registrarEnvio();
        assertNull(n.getErro()); assertEquals(StatusNotificacao.ENVIADA,n.getStatus());
    }
    @Test void registraFalhaSemAtingirLimite() {
        Notificacao n=nova(); n.registrarFalha("timeout",3);
        assertAll(() -> assertEquals(StatusNotificacao.PENDENTE,n.getStatus()),
                () -> assertEquals(1,n.getTentativas()),() -> assertEquals("timeout",n.getErro()));
    }
    @Test void marcaFalhaAoAtingirMaximoDeTentativas() {
        Notificacao n=nova(); n.registrarFalha("erro 1",3); n.registrarFalha("erro 2",3); n.registrarFalha("erro 3",3);
        assertEquals(StatusNotificacao.FALHADA,n.getStatus());
        assertEquals(3,n.getTentativas());
    }
    @Test void novasFalhasIncrementamTentativas() {
        Notificacao n=nova(); n.registrarFalha("a",5); n.registrarFalha("b",5);
        assertEquals(2,n.getTentativas()); assertEquals("b",n.getErro());
    }
}
