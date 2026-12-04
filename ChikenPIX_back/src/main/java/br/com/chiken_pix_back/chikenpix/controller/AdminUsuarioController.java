package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.enumerations.Perfil;
import br.com.chiken_pix_back.chikenpix.model.Usuario;
import br.com.chiken_pix_back.chikenpix.repository.UserRepository;
import br.com.chiken_pix_back.chikenpix.service.AdminGuard;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/admin/usuarios")
public class AdminUsuarioController {

    private final UserRepository userRepository;
    private final AdminGuard adminGuard;

    public AdminUsuarioController(UserRepository userRepository, AdminGuard adminGuard) {
        this.userRepository = userRepository;
        this.adminGuard = adminGuard;
    }

    public record UsuarioAdminDTO(String id, String nome, String email, String cpf, Perfil perfil) {}

    public record AlterarPerfilDTO(Perfil perfil) {}

    @GetMapping
    public List<UsuarioAdminDTO> listar(@RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);

        return userRepository.findAll().stream()
                .map(u -> new UsuarioAdminDTO(u.getId(), u.getNome(), u.getEmail(), u.getCpf(), u.getPerfil()))
                .toList();
    }

    @GetMapping("/{id}")
    public UsuarioAdminDTO buscar(@PathVariable String id,
                                  @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);

        Usuario u = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado"));

        return new UsuarioAdminDTO(u.getId(), u.getNome(), u.getEmail(), u.getCpf(), u.getPerfil());
    }

    @PutMapping("/{id}/perfil")
    public ResponseEntity<Void> alterarPerfil(@PathVariable String id,
                                              @RequestBody AlterarPerfilDTO body,
                                              @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);

        if (body == null || body.perfil() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Perfil é obrigatório");
        }

        if (id.equals(adminId) && body.perfil() != Perfil.ADMIN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Um administrador não pode remover o próprio perfil");
        }

        Usuario usuario = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado"));

        usuario.setPerfil(body.perfil());
        userRepository.save(usuario);

        return ResponseEntity.noContent().build();
    }
}