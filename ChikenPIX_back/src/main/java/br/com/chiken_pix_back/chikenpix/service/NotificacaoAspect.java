package br.com.chiken_pix_back.chikenpix.service;

import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.stereotype.Component;

@Aspect
@Component
public class NotificacaoAspect {

    private final NotificacaoService notificacaoService;

    public NotificacaoAspect(NotificacaoService notificacaoService) {
        this.notificacaoService = notificacaoService;
    }

    private static final org.slf4j.Logger log =
            org.slf4j.LoggerFactory.getLogger(NotificacaoAspect.class);

    @AfterReturning(
            "execution(* br.com.chiken_pix_back.chikenpix.model.Banco.concluirTransacao(..)) "
                    + "|| execution(* br.com.chiken_pix_back.chikenpix.model.Banco.executarTransacaoAgendada(..))")
    public void aposConcluir(JoinPoint jp) {
        log.info("NotificacaoAspect disparou para a transacao {}", jp.getArgs()[0]);
        notificacaoService.notificarConclusao((String) jp.getArgs()[0]);
    }
}