package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusTransacao;
import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.model.Transacao;
import br.com.chiken_pix_back.chikenpix.service.AdminGuard;
import br.com.chiken_pix_back.chikenpix.service.RelatorioTransacaoService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/admin/relatorios/transacoes")
public class AdminRelatorioController {

    private final RelatorioTransacaoService relatorioTransacaoService;
    private final AdminGuard adminGuard;

    public AdminRelatorioController(RelatorioTransacaoService relatorioTransacaoService, AdminGuard adminGuard) {
        this.relatorioTransacaoService = relatorioTransacaoService;
        this.adminGuard = adminGuard;
    }

    public record RelatorioTransacaoDTO(
            String id,
            LocalDateTime dataHora,
            BigDecimal valor,
            StatusTransacao status,
            String direcao,
            String contraparteNome,
            String contraparteConta
    ) {
        public static RelatorioTransacaoDTO from(Transacao t, String numeroContaUsuario) {
            boolean enviada = t.getOrigem() != null
                    && numeroContaUsuario.equals(t.getOrigem().getNumeroConta());

            ContaBancaria contraparte = enviada ? t.getDestino() : t.getOrigem();

            String nome = (contraparte != null && contraparte.getUsuario() != null)
                    ? contraparte.getUsuario().getNome()
                    : "Usuário ChickenPix";

            String conta = contraparte != null ? contraparte.getNumeroConta() : "";

            return new RelatorioTransacaoDTO(
                    t.getId(),
                    t.getDataExibicao(),
                    t.getValor(),
                    t.getStatus(),
                    enviada ? "ENVIADA" : "RECEBIDA",
                    nome,
                    conta
            );
        }
    }

   @GetMapping("/usuario/{usuarioId}")
public List<RelatorioTransacaoDTO> porUsuario(@PathVariable String usuarioId,
                                              @RequestHeader("X-Usuario-Id") String adminId) {
    adminGuard.exigirAdmin(adminId);

    String numeroContaUsuario = relatorioTransacaoService.numeroContaDoUsuario(usuarioId);
    List<Transacao> transacoes = relatorioTransacaoService.listarTransacoesDoUsuario(usuarioId);

    return transacoes.stream()
            .map(t -> RelatorioTransacaoDTO.from(t, numeroContaUsuario))
            .toList();

         }
}