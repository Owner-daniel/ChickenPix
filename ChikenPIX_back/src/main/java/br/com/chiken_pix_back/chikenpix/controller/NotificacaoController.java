package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.DTO.FrontIntegrationDTOs.NotificacaoTransacaoResponse;
import br.com.chiken_pix_back.chikenpix.enumerations.CanalNotificacao;
import br.com.chiken_pix_back.chikenpix.enumerations.StatusNotificacao;
import br.com.chiken_pix_back.chikenpix.model.Notificacao;
import br.com.chiken_pix_back.chikenpix.service.NotificacaoService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/notificacoes")
public class NotificacaoController {

    private final NotificacaoService notificacaoService;

    public NotificacaoController(NotificacaoService notificacaoService) {
        this.notificacaoService = notificacaoService;
    }
//
//    @GetMapping("/{numeroConta}")
//    public List<NotificacaoTransacaoResponse> listar(@PathVariable String numeroConta) {
//        return notificacaoService.listarNotificacoes(numeroConta)
//                .stream()
//                .map(t -> NotificacaoTransacaoResponse.from(t, numeroConta))
//                .toList();
//    }

    public record CanalRequest(CanalNotificacao canal) {}

    public record NotificacaoEnviadaResponse(
            String id, String transacaoId, CanalNotificacao canal, String destino,
            String mensagem, StatusNotificacao status, int tentativas, String erro,
            LocalDateTime criadaEm, LocalDateTime ultimaTentativa) {
        public static NotificacaoEnviadaResponse from(Notificacao n) {
            return new NotificacaoEnviadaResponse(n.getId(), n.getTransacaoId(), n.getCanal(),
                    n.getDestino(), n.getMensagem(), n.getStatus(), n.getTentativas(),
                    n.getErro(), n.getCriadaEm(), n.getUltimaTentativa());
        }
    }

    @GetMapping("/{numeroConta}/enviadas")
    public List<NotificacaoEnviadaResponse> listarEnviadas(@PathVariable String numeroConta) {
        return notificacaoService.listarEnviadas(numeroConta)
                .stream()
                .map(NotificacaoEnviadaResponse::from)
                .toList();
    }

    @PatchMapping("/{numeroConta}/canal")
    public CanalRequest definirCanal(@PathVariable String numeroConta, @RequestBody CanalRequest req) {
        return new CanalRequest(notificacaoService.definirCanal(numeroConta, req.canal()));
    }
}