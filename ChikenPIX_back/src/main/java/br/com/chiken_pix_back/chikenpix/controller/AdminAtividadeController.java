package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.enumerations.TipoAtividade;
import br.com.chiken_pix_back.chikenpix.model.Atividade;
import br.com.chiken_pix_back.chikenpix.service.AdminGuard;
import br.com.chiken_pix_back.chikenpix.service.AtividadeService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

@RestController
@RequestMapping("/admin/atividades")
public class AdminAtividadeController {

    private final AtividadeService atividadeService;
    private final AdminGuard adminGuard;

    public AdminAtividadeController(AtividadeService atividadeService, AdminGuard adminGuard) {
        this.atividadeService = atividadeService;
        this.adminGuard = adminGuard;
    }

    public record AtividadeDTO(TipoAtividade tipo, String descricao, LocalDateTime dataHora) {}

    @GetMapping
    public Map<String, List<AtividadeDTO>> listarAgrupadasPorUsuario(
            @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);

        return atividadeService.listarTodas().stream()
                .collect(groupingBy(
                        a -> a.getUsuario().getNome() + " (" + a.getUsuario().getId() + ")",
                        LinkedHashMap::new,
                        mapping(a -> new AtividadeDTO(a.getTipo(), a.getDescricao(), a.getDataHora()),
                                toList())));
    }
}