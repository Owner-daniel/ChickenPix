package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.DTO.FrontIntegrationDTOs.LoginRequest;
import br.com.chiken_pix_back.chikenpix.DTO.FrontIntegrationDTOs.UsuarioLoginResponse;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoAtividade;
import br.com.chiken_pix_back.chikenpix.model.Banco;
import br.com.chiken_pix_back.chikenpix.model.Usuario;
<<<<<<< HEAD
import br.com.chiken_pix_back.chikenpix.service.AdminGuard;
=======
>>>>>>> 9e135af (feat: histórico de atividades e registro de login)
import br.com.chiken_pix_back.chikenpix.service.AtividadeService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/usuarios")
public class UsuarioController {

    private final Banco banco;
    private final AtividadeService atividadeService;
<<<<<<< HEAD
    private final AdminGuard adminGuard;

    public UsuarioController(Banco banco, AtividadeService atividadeService, AdminGuard adminGuard) {
        this.banco = banco;
        this.atividadeService = atividadeService;
        this.adminGuard = adminGuard;
=======

    public UsuarioController(Banco banco, AtividadeService atividadeService) {
        this.banco = banco;
        this.atividadeService = atividadeService;
>>>>>>> 9e135af (feat: histórico de atividades e registro de login)
    }

    public record CadastrarUsuarioRequest(
            String nome, String email, String cpf, String cnpj, String senha, String telefone) {}

    @PostMapping
    public Usuario cadastrar(@RequestBody CadastrarUsuarioRequest req) {
        return banco.cadastrarUsuario(req.nome(), req.email(), req.cpf(), req.senha(), req.cnpj(), req.telefone());
    }

    @PostMapping("/login")
    public UsuarioLoginResponse login(@RequestBody LoginRequest req) {
        Usuario usuario = banco.autenticarUsuario(req.email(), req.senha());
        atividadeService.registrar(usuario.getId(), TipoAtividade.LOGIN, "Login realizado");
        return UsuarioLoginResponse.from(usuario);
    }

    public record AtualizarUsuarioRequest(
            String nome, String email, String senha, String telefone) {}

    @PutMapping("/{id}")
    public UsuarioLoginResponse atualizar(@PathVariable String id, @RequestBody AtualizarUsuarioRequest req) {
        Usuario atualizado = banco.atualizarUsuario(id, req.nome(), req.email(), req.senha(), req.telefone());
        atividadeService.registrar(id, TipoAtividade.EDICAO, "Dados do usuário atualizados");
        return UsuarioLoginResponse.from(atualizado);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> remover(@PathVariable String id,
                                        @RequestHeader("X-Usuario-Id") String adminId) {
        adminGuard.exigirAdmin(adminId);
        banco.removerUsuario(id);
        atividadeService.registrar(adminId, TipoAtividade.REMOCAO, "Usuário " + id + " removido");
        return ResponseEntity.noContent().build();
    }
}