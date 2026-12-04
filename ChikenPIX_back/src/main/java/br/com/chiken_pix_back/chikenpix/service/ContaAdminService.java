package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusConta;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoAtividade;
import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.repository.ContaBancariaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ContaAdminService {

    private final ContaBancariaRepository contaRepository;
    private final AtividadeService atividadeService;

    public ContaAdminService(ContaBancariaRepository contaRepository, AtividadeService atividadeService) {
        this.contaRepository = contaRepository;
        this.atividadeService = atividadeService;
    }

    @Transactional(readOnly = true)
    public List<ContaBancaria> listarBloqueadas() {
        return contaRepository.findByStatus(StatusConta.BLOQUEADA_FRAUDE);
    }

    @Transactional
    public ContaBancaria desbloquear(String numeroConta, String adminId) {
        ContaBancaria conta = contaRepository.findById(numeroConta)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conta não encontrada"));

        if (conta.getStatus() != StatusConta.BLOQUEADA_FRAUDE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A conta não está bloqueada");
        }

        conta.desbloquear();
        ContaBancaria salva = contaRepository.save(conta);

        atividadeService.registrar(adminId, TipoAtividade.DESBLOQUEIO,
                "Conta " + numeroConta + " desbloqueada");
        return salva;
    }
}