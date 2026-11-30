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

    @AfterReturning(
            "execution(* br.com.chiken_pix_back.chikenpix.model.Banco.concluirTransacao(..)) "
                    + "|| execution(* br.com.chiken_pix_back.chikenpix.model.Banco.executarTransacaoAgendada(..))")
    public void aposConcluir(JoinPoint jp) {
        notificacaoService.notificarConclusao((String) jp.getArgs()[0]);
    }
}