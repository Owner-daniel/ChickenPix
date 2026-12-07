package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusContestacao;
import br.com.chiken_pix_back.chikenpix.enumerations.StatusTransacao;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoTransacao;
import br.com.chiken_pix_back.chikenpix.model.Banco;
import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.model.ContestacaoPix;
import br.com.chiken_pix_back.chikenpix.model.Transacao;
import br.com.chiken_pix_back.chikenpix.model.Usuario;
import br.com.chiken_pix_back.chikenpix.repository.ContestacaoPixRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ContestacaoPixService {

    private final ContestacaoPixRepository contestacaoRepository;
    private final Banco banco;

    public ContestacaoPixService(ContestacaoPixRepository contestacaoRepository, Banco banco) {
        this.contestacaoRepository = contestacaoRepository;
        this.banco = banco;
    }

    @Transactional
    public ContestacaoPix criar(String usuarioId, String transacaoId, String motivo) {
        if (motivo == null || motivo.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o motivo da contestação");
        }

        Usuario usuario = banco.getUsuario(usuarioId);
        Transacao transacao = banco.buscarTransacao(transacaoId);

        ContaBancaria origem = transacao.getOrigem();
        boolean ehPagador = origem != null
                && origem.getUsuario() != null
                && usuarioId.equals(origem.getUsuario().getId());
        if (!ehPagador) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Somente o pagador pode contestar esta transação");
        }

        if (transacao.getTipo() != TipoTransacao.PIX_ENVIADO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este tipo de transação não pode ser contestado");
        }

        if (transacao.getStatus() != StatusTransacao.CONCLUIDA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Somente transações concluídas podem ser contestadas");
        }

        if (contestacaoRepository.existsByTransacao_IdAndStatus(transacaoId, StatusContestacao.PENDENTE)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Esta transação já possui uma contestação pendente");
        }

        return contestacaoRepository.save(new ContestacaoPix(transacao, usuario, motivo.trim()));
    }

    @Transactional(readOnly = true)
    public List<ContestacaoPix> listarDoUsuario(String usuarioId) {
        return contestacaoRepository.findByUsuario_IdOrderByDataPedidoDesc(usuarioId);
    }

    @Transactional(readOnly = true)
    public List<ContestacaoPix> listarPendentes() {
        return contestacaoRepository.findByStatusOrderByDataPedidoAsc(StatusContestacao.PENDENTE);
    }

    @Transactional
    public ContestacaoPix aceitar(String contestacaoId) {
        ContestacaoPix contestacao = buscarPendente(contestacaoId);
        banco.estornarTransacao(contestacao.getTransacao().getId());
        contestacao.aceitar();
        return contestacaoRepository.save(contestacao);
    }

    @Transactional
    public ContestacaoPix negar(String contestacaoId) {
        ContestacaoPix contestacao = buscarPendente(contestacaoId);
        contestacao.negar();
        return contestacaoRepository.save(contestacao);
    }

    private ContestacaoPix buscarPendente(String contestacaoId) {
        ContestacaoPix contestacao = contestacaoRepository.findById(contestacaoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contestação não encontrada"));
        if (!contestacao.estaPendente()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Contestação já foi processada");
        }
        return contestacao;
    }
}