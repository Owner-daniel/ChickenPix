package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusContestacao;
import br.com.chiken_pix_back.chikenpix.model.ContestacaoPix;
import br.com.chiken_pix_back.chikenpix.service.ContestacaoPixService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/contestacoes-pix")
public class ContestacaoPixController {

    private final ContestacaoPixService contestacaoPixService;

    public ContestacaoPixController(ContestacaoPixService contestacaoPixService) {
        this.contestacaoPixService = contestacaoPixService;
    }

    public record CriarContestacaoRequest(String transacaoId, String motivo) {}

    public record ContestacaoResponse(String id, String transacaoId, String motivo,
                                      StatusContestacao status, LocalDateTime dataPedido) {
        public static ContestacaoResponse from(ContestacaoPix c) {
            return new ContestacaoResponse(c.getId(), c.getTransacao().getId(), c.getMotivo(),
                    c.getStatus(), c.getDataPedido());
        }
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContestacaoResponse criar(@RequestHeader("X-Usuario-Id") String usuarioId,
                                     @RequestBody CriarContestacaoRequest req) {
        ContestacaoPix c = contestacaoPixService.criar(usuarioId, req.transacaoId(), req.motivo());
        return ContestacaoResponse.from(c);
    }

    // Contestações feitas pelo próprio usuário (mais recentes primeiro)
    @GetMapping
    public List<ContestacaoResponse> minhas(@RequestHeader("X-Usuario-Id") String usuarioId) {
        return contestacaoPixService.listarDoUsuario(usuarioId).stream()
                .map(ContestacaoResponse::from)
                .toList();
    }
}
