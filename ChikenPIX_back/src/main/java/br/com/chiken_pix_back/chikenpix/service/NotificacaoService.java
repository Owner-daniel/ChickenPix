package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.CanalNotificacao;
import br.com.chiken_pix_back.chikenpix.model.Banco;
import br.com.chiken_pix_back.chikenpix.model.Notificacao;
import br.com.chiken_pix_back.chikenpix.model.Transacao;
import br.com.chiken_pix_back.chikenpix.model.Usuario;
import br.com.chiken_pix_back.chikenpix.repository.NotificacaoRepository;
import jakarta.transaction.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.util.List;
import static br.com.chiken_pix_back.chikenpix.enumerations.CanalNotificacao.*;

@Service
public class NotificacaoService {
    private final Banco banco;
    private final NotificacaoRepository notificacoes;

    public NotificacaoService(Banco banco, NotificacaoRepository notificacoes) {
        this.banco = banco;
        this.notificacoes = notificacoes;
    }

    public void notificarConclusao(String transacaoId) {
        Transacao t = banco.buscarTransacao(transacaoId);
        registrar(t.getOrigem().getUsuario(), transacaoId, "PIX enviado: R$ " + t.getValor());
        registrar(t.getDestino().getUsuario(), transacaoId, "PIX recebido: R$ " + t.getValor());
    }

    private void registrar(Usuario usuario, String transacaoId, String mensagem) {
        if (usuario == null || usuario.getCanalNotificacao() == CanalNotificacao.NENHUM) return;
        String destino = usuario.getCanalNotificacao() == CanalNotificacao.EMAIL
                ? usuario.getEmail()
                : usuario.getTelefone();
        notificacoes.save(new Notificacao(transacaoId, usuario.getCanalNotificacao(), destino, mensagem));
    }

    public List<Notificacao> listarEnviadas(String numeroConta) {
        Usuario u = banco.getConta(numeroConta).getUsuario();
        return notificacoes.findByDestinoInOrderByCriadaEmDesc(List.of(u.getEmail(), u.getTelefone()));
    }

    @Transactional
    public CanalNotificacao definirCanal(String numeroConta, CanalNotificacao canal) {
        if (canal == null) {
            throw new IllegalArgumentException("Error: Canal de notificação inválido.");
        }
        Usuario u = banco.getConta(numeroConta).getUsuario();
        u.setCanalNotificacao(canal);
        return canal;
    }

}