package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.service.AdminGuard;
import br.com.chiken_pix_back.chikenpix.service.ContaAdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin/contas")
public class AdminContaController {

    private final ContaAdminService contaAdminService;
    private final AdminGuard adminGuard;

    public AdminContaController(ContaAdminService contaAdminService, AdminGuard adminGuard) {
        this.contaAdminService = contaAdminService;
        this.adminGuard = adminGuard;
    }

    public record ContaBloqueadaDTO(
            String numeroConta,
            String usuarioId,
            String usuarioNome,
            String usuarioCpf
    ) {
        public static ContaBloqueadaDTO from(ContaBancaria c) {
            return new ContaBloqueadaDTO(
                    c.getNumeroConta(),
                    c.getUsuario().getId(),
                    c.getUsuario().getNome(),
                    c.getUsuario().getCpf()
            );
        }
    }

    @GetMapping("/bloqueadas")
    public List<ContaBloqueadaDTO> listarBloqueadas(@RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);

        return contaAdminService.listarBloqueadas().stream()
                .map(ContaBloqueadaDTO::from)
                .toList();
    }

    @PutMapping("/{numeroConta}/desbloquear")
    public ResponseEntity<Void> desbloquear(@PathVariable String numeroConta,
                                            @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);

        contaAdminService.desbloquear(numeroConta, adminId);
        return ResponseEntity.noContent().build();
    }
}