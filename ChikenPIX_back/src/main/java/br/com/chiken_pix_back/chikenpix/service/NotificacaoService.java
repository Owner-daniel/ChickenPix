package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.model.Banco;
import br.com.chiken_pix_back.chikenpix.model.Transacao;
import br.com.chiken_pix_back.chikenpix.model.Usuario;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.util.List;
import static br.com.chiken_pix_back.chikenpix.enumerations.CanalNotificacao.*;

@Service
public class NotificacaoService {
    private Banco banco;

    public NotificacaoService(Banco banco) {
        this.banco = banco;
    }

    public List<Transacao> listarNotificacoes(String numeroConta) {
        return banco.consultarNotificacoes(numeroConta);
    }

    private static final Logger log = LoggerFactory.getLogger(NotificacaoService.class);

    public void notificarConclusao(String transacaoId) {
        Transacao t = banco.buscarTransacao(transacaoId);
        notificar(t.getOrigem().getUsuario(), "PIX enviado: R$ " + t.getValor());
        notificar(t.getDestino().getUsuario(), "PIX recebido: R$ " + t.getValor());
    }

    private void notificar(Usuario usuario, String mensagem) {
        if (usuario == null) return;
        switch (usuario.getCanalNotificacao()) {
            case EMAIL -> log.info("[EMAIL para {}] {}", usuario.getEmail(), mensagem);
            case SMS -> log.info("[SMS para {}] {}", usuario.getTelefone(), mensagem);
            case NENHUM -> { }
        }
    }
}