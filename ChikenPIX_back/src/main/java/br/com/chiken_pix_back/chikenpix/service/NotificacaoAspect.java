package br.com.chiken_pix_back.chikenpix.service;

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
            value = "execution(* br.com.chiken_pix_back.chikenpix.model.Banco.concluirTransacao(..)) && args(id)",
            argNames = "id")
    public void aposConcluir(String id) {
        notificacaoService.notificarConclusao(id);
    }
}