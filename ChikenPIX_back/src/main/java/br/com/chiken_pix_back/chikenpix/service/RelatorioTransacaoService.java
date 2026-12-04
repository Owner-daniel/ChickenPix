package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.model.Transacao;
import br.com.chiken_pix_back.chikenpix.model.Usuario;
import br.com.chiken_pix_back.chikenpix.repository.TransacaoRepository;
import br.com.chiken_pix_back.chikenpix.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

@Service
public class RelatorioTransacaoService {

    private final UserRepository userRepository;
    private final TransacaoRepository transacaoRepository;

    public RelatorioTransacaoService(UserRepository userRepository, TransacaoRepository transacaoRepository) {
        this.userRepository = userRepository;
        this.transacaoRepository = transacaoRepository;
    }

    @Transactional(readOnly = true)
    public String numeroContaDoUsuario(String usuarioId) {
        Usuario usuario = userRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado"));
        if (usuario.getConta() == null) {
            return null;
        }
        return usuario.getConta().getNumeroConta();
    }

    @Transactional(readOnly = true)
    public List<Transacao> listarTransacoesDoUsuario(String usuarioId) {
        String numeroConta = numeroContaDoUsuario(usuarioId);
        if (numeroConta == null) {
            return List.of();
        }

        return transacaoRepository.findAll().stream()
                .filter(t -> envolveConta(t, numeroConta))
                .sorted(Comparator.comparing(Transacao::getDataExibicao,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Transacao> listarTransacoesPorData(LocalDate data) {
        return transacaoRepository.findAll().stream()
                .filter(t -> t.getDataExibicao() != null && data.equals(t.getDataExibicao().toLocalDate()))
                .sorted(Comparator.comparing(Transacao::getDataExibicao))
                .toList();
    }

    private boolean envolveConta(Transacao t, String numeroConta) {
        boolean enviada = t.getOrigem() != null && numeroConta.equals(t.getOrigem().getNumeroConta());
        boolean recebida = t.getDestino() != null && numeroConta.equals(t.getDestino().getNumeroConta());
        return enviada || recebida;
    }
}