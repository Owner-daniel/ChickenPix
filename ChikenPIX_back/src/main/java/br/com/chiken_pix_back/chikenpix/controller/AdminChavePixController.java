package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusChavePix;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoChavePix;
import br.com.chiken_pix_back.chikenpix.model.ChavePix;
import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.service.AdminGuard;
import br.com.chiken_pix_back.chikenpix.service.ChavePixAdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;

@RestController
@RequestMapping("/admin/chaves-pix")
public class AdminChavePixController {

    private final ChavePixAdminService chavePixAdminService;
    private final AdminGuard adminGuard;

    public AdminChavePixController(ChavePixAdminService chavePixAdminService, AdminGuard adminGuard) {
        this.chavePixAdminService = chavePixAdminService;
        this.adminGuard = adminGuard;
    }

    public record ChaveAdminDTO(Long id, TipoChavePix tipo, String chave, StatusChavePix status) {
        public static ChaveAdminDTO from(ChavePix c) {
            return new ChaveAdminDTO(c.getId(), c.getTipoChave(), c.getChave(), c.getStatus());
        }
    }

    public record ChavesPorCpfDTO(String cpf, String usuarioNome, List<ChaveAdminDTO> chaves) {}

    @GetMapping("/agrupadas")
    public List<ChavesPorCpfDTO> listarAgrupadasPorCpf(@RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);

        Map<String, List<ContaBancaria>> porCpf = chavePixAdminService.listarContas().stream()
                .filter(c -> c.getUsuario().getCpf() != null)
                .filter(c -> !c.getChavesPix().isEmpty())
                .collect(groupingBy(c -> c.getUsuario().getCpf(), LinkedHashMap::new, toList()));

        return porCpf.entrySet().stream()
                .map(e -> new ChavesPorCpfDTO(
                        e.getKey(),
                        e.getValue().get(0).getUsuario().getNome(),
                        e.getValue().stream()
                                .flatMap(conta -> conta.getChavesPix().stream())
                                .map(ChaveAdminDTO::from)
                                .toList()))
                .toList();
    }

    @PatchMapping("/{id}/suspender")
    public ResponseEntity<Void> suspenderUma(@PathVariable Long id,
                                             @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);
        chavePixAdminService.suspenderChave(id, adminId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/usuarios/{cpf}/suspender")
    public ResponseEntity<Void> suspenderTodasDoCpf(@PathVariable String cpf,
                                                    @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);
        chavePixAdminService.suspenderTodasDoCpf(cpf, adminId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/reativar")
    public ResponseEntity<Void> reativarUma(@PathVariable Long id,
                                            @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);
        chavePixAdminService.reativarChave(id, adminId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/usuarios/{cpf}/reativar")
    public ResponseEntity<Void> reativarTodasDoCpf(@PathVariable String cpf,
                                                   @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);
        chavePixAdminService.reativarTodasDoCpf(cpf, adminId);
        return ResponseEntity.noContent().build();
    }
}
