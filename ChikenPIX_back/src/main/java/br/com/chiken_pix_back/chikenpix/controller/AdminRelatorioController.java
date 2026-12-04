package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusTransacao;
import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.model.Transacao;
import br.com.chiken_pix_back.chikenpix.service.AdminGuard;
import br.com.chiken_pix_back.chikenpix.service.RelatorioTransacaoService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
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

    // ---------- Tarefa: transações de um usuário ----------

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
                    && numeroContaUsuario != null
                    && numeroContaUsuario.equals(t.getOrigem().getNumeroConta());

            ContaBancaria contraparte = enviada ? t.getDestino() : t.getOrigem();

            return new RelatorioTransacaoDTO(
                    t.getId(),
                    t.getDataExibicao(),
                    t.getValor(),
                    t.getStatus(),
                    enviada ? "ENVIADA" : "RECEBIDA",
                    nomeTitular(contraparte),
                    contraparte != null ? contraparte.getNumeroConta() : ""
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

    // ---------- Tarefa: transações em uma data ----------

    public record TransacaoDataDTO(
            String id,
            LocalDateTime dataHora,
            BigDecimal valor,
            StatusTransacao status,
            String origemConta,
            String origemNome,
            String destinoConta,
            String destinoNome
    ) {
        public static TransacaoDataDTO from(Transacao t) {
            ContaBancaria origem = t.getOrigem();
            ContaBancaria destino = t.getDestino();
            return new TransacaoDataDTO(
                    t.getId(),
                    t.getDataExibicao(),
                    t.getValor(),
                    t.getStatus(),
                    origem != null ? origem.getNumeroConta() : null,
                    nomeTitular(origem),
                    destino != null ? destino.getNumeroConta() : null,
                    nomeTitular(destino)
            );
        }
    }

    @GetMapping
    public List<TransacaoDataDTO> porData(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data,
            @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);

        return relatorioTransacaoService.listarTransacoesPorData(data).stream()
                .map(TransacaoDataDTO::from)
                .toList();
    }

    // ---------- Auxiliar ----------

    private static String nomeTitular(ContaBancaria conta) {
        if (conta == null || conta.getUsuario() == null) {
            return "Usuário ChickenPix";
        }
        return conta.getUsuario().getNome();
    }
}