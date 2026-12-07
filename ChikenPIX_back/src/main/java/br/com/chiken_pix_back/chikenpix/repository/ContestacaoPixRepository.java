package br.com.chiken_pix_back.chikenpix.repository;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusContestacao;
import br.com.chiken_pix_back.chikenpix.model.ContestacaoPix;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ContestacaoPixRepository extends JpaRepository<ContestacaoPix, String> {

    List<ContestacaoPix> findByStatusOrderByDataPedidoAsc(StatusContestacao status);

    List<ContestacaoPix> findByUsuario_IdOrderByDataPedidoDesc(String usuarioId);

    boolean existsByTransacao_IdAndStatus(String transacaoId, StatusContestacao status);
}