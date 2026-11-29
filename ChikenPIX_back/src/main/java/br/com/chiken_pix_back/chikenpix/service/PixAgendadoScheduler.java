package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusTransacao;
import br.com.chiken_pix_back.chikenpix.model.Banco;
import br.com.chiken_pix_back.chikenpix.model.Transacao;
import br.com.chiken_pix_back.chikenpix.repository.TransacaoRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class PixAgendadoScheduler {

    private static final Logger log = LoggerFactory.getLogger(PixAgendadoScheduler.class);

    private final Banco banco;
    private final TransacaoRepository transacoes;

    public PixAgendadoScheduler(Banco banco, TransacaoRepository transacoes) {
        this.banco = banco;
        this.transacoes = transacoes;
    }

    @Scheduled(fixedDelay = 30000)
    public void executarAgendadas() {
        List<Transacao> vencidas = transacoes
                .findByStatusAndDataAgendamentoLessThanEqual(StatusTransacao.AGENDADA, LocalDateTime.now());

        for (Transacao t : vencidas) {
            try {
                banco.executarTransacaoAgendada(t.getId());
                log.info("Pix agendado {} concluido", t.getId());
            } catch (RuntimeException e) {
                log.warn("Pix agendado {} falhou: {}", t.getId(), e.getMessage());
                banco.marcarTransacaoFalhada(t.getId());
            }
        }
    }
}