package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusNotificacao;
import br.com.chiken_pix_back.chikenpix.model.Notificacao;
import br.com.chiken_pix_back.chikenpix.repository.NotificacaoRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class NotificacaoScheduler {

    private static final Logger log = LoggerFactory.getLogger(NotificacaoScheduler.class);
    private static final int MAX_TENTATIVAS = 3;

    private final NotificacaoRepository notificacoes;
    private final double probabilidadeFalha;

    public NotificacaoScheduler(NotificacaoRepository notificacoes,
                                @Value("${notificacao.probabilidade-falha:0.0}") double probabilidadeFalha) {
        this.notificacoes = notificacoes;
        this.probabilidadeFalha = probabilidadeFalha;
    }

    @Scheduled(fixedDelay = 10000)
    public void enviarPendentes() {
        for (Notificacao n : notificacoes.findByStatus(StatusNotificacao.PENDENTE)) {
            try {
                enviar(n);
                n.registrarEnvio();
                log.info("[{} para {}] {} (tentativa {})", n.getCanal(), n.getDestino(), n.getMensagem(), n.getTentativas());
            } catch (RuntimeException e) {
                n.registrarFalha(e.getMessage(), MAX_TENTATIVAS);
                log.warn("Falha ao notificar {} (tentativa {}): {}", n.getDestino(), n.getTentativas(), e.getMessage());
            }
            notificacoes.save(n);
        }
    }

    private void enviar(Notificacao n) {
        if (Math.random() < probabilidadeFalha) {
            throw new IllegalStateException("Falha simulada no envio por " + n.getCanal());
        }
        // aqui entraria a integracao real (servidor de e-mail ou provedor de SMS)
    }
}