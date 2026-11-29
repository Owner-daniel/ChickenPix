package br.com.chiken_pix_back.chikenpix.repository;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusNotificacao;
import br.com.chiken_pix_back.chikenpix.model.Notificacao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificacaoRepository extends JpaRepository<Notificacao, String> {
    List<Notificacao> findByStatus(StatusNotificacao status);

    List<Notificacao> findByDestinoInOrderByCriadaEmDesc(List<String> destinos);
}