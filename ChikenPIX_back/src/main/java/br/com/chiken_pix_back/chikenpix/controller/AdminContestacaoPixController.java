package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusContestacao;
import br.com.chiken_pix_back.chikenpix.model.ContestacaoPix;
import br.com.chiken_pix_back.chikenpix.service.AdminGuard;
import br.com.chiken_pix_back.chikenpix.service.ContestacaoPixService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/admin/contestacoes")
public class AdminContestacaoPixController {

    private final ContestacaoPixService contestacaoPixService;
    private final AdminGuard adminGuard;

    public AdminContestacaoPixController(ContestacaoPixService contestacaoPixService, AdminGuard adminGuard) {
        this.contestacaoPixService = contestacaoPixService;
        this.adminGuard = adminGuard;
    }

    public record ContestacaoAdminDTO(
            String id,
            LocalDateTime dataPedido,
            String motivo,
            String transacaoId,
            BigDecimal valor,
            String usuarioId,
            String usuarioNome,
            String usuarioCpf,
            StatusContestacao status
    ) {
        public static ContestacaoAdminDTO from(ContestacaoPix c) {
            return new ContestacaoAdminDTO(
                    c.getId(),
                    c.getDataPedido(),
                    c.getMotivo(),
                    c.getTransacao().getId(),
                    c.getTransacao().getValor(),
                    c.getUsuario().getId(),
                    c.getUsuario().getNome(),
                    c.getUsuario().getCpf(),
                    c.getStatus()
            );
        }
    }

    @GetMapping
    public List<ContestacaoAdminDTO> listarPendentes(@RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);
        return contestacaoPixService.listarPendentes().stream()
                .map(ContestacaoAdminDTO::from)
                .toList();
    }

    @PostMapping("/{id}/aceitar")
    public ContestacaoAdminDTO aceitar(@PathVariable String id,
                                       @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);
        return ContestacaoAdminDTO.from(contestacaoPixService.aceitar(id));
    }

    @PostMapping("/{id}/negar")
    public ContestacaoAdminDTO negar(@PathVariable String id,
                                     @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);
        return ContestacaoAdminDTO.from(contestacaoPixService.negar(id));
    }
}