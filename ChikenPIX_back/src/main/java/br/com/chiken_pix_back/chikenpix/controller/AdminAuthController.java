package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.DTO.FrontIntegrationDTOs.LoginRequest;
import br.com.chiken_pix_back.chikenpix.DTO.FrontIntegrationDTOs.UsuarioLoginResponse;
import br.com.chiken_pix_back.chikenpix.enumerations.Perfil;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoAtividade;
import br.com.chiken_pix_back.chikenpix.model.Banco;
import br.com.chiken_pix_back.chikenpix.model.Usuario;
import br.com.chiken_pix_back.chikenpix.repository.UserRepository;
import br.com.chiken_pix_back.chikenpix.service.AdminGuard;
import br.com.chiken_pix_back.chikenpix.service.AtividadeService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/admin/auth")
public class AdminAuthController {

    private final Banco banco;
    private final UserRepository userRepository;
    private final AdminGuard adminGuard;
    private final AtividadeService atividadeService;

    public AdminAuthController(Banco banco, UserRepository userRepository,
                               AdminGuard adminGuard, AtividadeService atividadeService) {
        this.banco = banco;
        this.userRepository = userRepository;
        this.adminGuard = adminGuard;
        this.atividadeService = atividadeService;
    }

    public record CadastrarAdminRequest(
            String nome, String email, String cpf, String cnpj, String senha, String telefone) {}

    // Se ainda não existe nenhum admin, o primeiro cadastro é livre (bootstrap).
    // Depois disso, só um admin autenticado pode cadastrar outro.
    @PostMapping("/cadastrar")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioLoginResponse cadastrar(
            @RequestHeader(value = "X-Usuario-Id", required = false) String adminId,
            @RequestBody CadastrarAdminRequest req) {

        boolean existeAdmin = userRepository.findAll().stream()
                .anyMatch(u -> u.getPerfil() == Perfil.ADMIN);

        if (existeAdmin) {
            adminGuard.exigirAdmin(adminId);
        }

        Usuario usuario = banco.cadastrarUsuario(
                req.nome(), req.email(), req.cpf(), req.senha(), req.cnpj(), req.telefone());
        usuario.setPerfil(Perfil.ADMIN);
        userRepository.save(usuario);

        atividadeService.registrar(usuario.getId(), TipoAtividade.CADASTRO, "Cadastro de administrador");
        return UsuarioLoginResponse.from(usuario);
    }

    // Login exclusivo de administradores: cliente com credenciais válidas recebe 403
    @PostMapping("/login")
    public UsuarioLoginResponse login(@RequestBody LoginRequest req) {
        Usuario usuario = banco.autenticarUsuario(req.email(), req.senha());

        if (usuario.getPerfil() != Perfil.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso restrito a administradores");
        }

        atividadeService.registrar(usuario.getId(), TipoAtividade.LOGIN, "Login de administrador realizado");
        return UsuarioLoginResponse.from(usuario);
    }
}