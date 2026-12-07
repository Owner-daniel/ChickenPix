package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusChavePix;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoAtividade;
import br.com.chiken_pix_back.chikenpix.model.ChavePix;
import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.repository.ContaBancariaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ChavePixAdminService {

    private final ContaBancariaRepository contaRepository;
    private final AtividadeService atividadeService;

    public ChavePixAdminService(ContaBancariaRepository contaRepository, AtividadeService atividadeService) {
        this.contaRepository = contaRepository;
        this.atividadeService = atividadeService;
    }

    @Transactional(readOnly = true)
    public List<ContaBancaria> listarContas() {
        return contaRepository.findAll();
    }

    @Transactional
    public void suspenderChave(Long chaveId, String adminId) {
        for (ContaBancaria conta : contaRepository.findAll()) {
            for (ChavePix chave : conta.getChavesPix()) {
                if (chave.getId().equals(chaveId)) {
                    chave.suspenderChave();
                    contaRepository.save(conta);
                    atividadeService.registrar(adminId, TipoAtividade.SUSPENSAO,
                            "Chave " + chave.getChave() + " suspensa");
                    return;
                }
            }
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Chave Pix não encontrada");
    }

    @Transactional
    public int suspenderTodasDoCpf(String cpf, String adminId) {
        List<ContaBancaria> contas = contaRepository.findAll().stream()
                .filter(c -> cpf.equals(c.getUsuario().getCpf()))
                .toList();

        if (contas.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Nenhum usuário encontrado para este CPF");
        }

        int total = 0;
        for (ContaBancaria conta : contas) {
            for (ChavePix chave : conta.getChavesPix()) {
                chave.suspenderChave();
                total++;
            }
            contaRepository.save(conta);
        }

        atividadeService.registrar(adminId, TipoAtividade.SUSPENSAO,
                "Todas as chaves do CPF " + cpf + " suspensas (" + total + ")");
        return total;
    }

    @Transactional
    public void reativarChave(Long chaveId, String adminId) {
        for (ContaBancaria conta : contaRepository.findAll()) {
            for (ChavePix chave : conta.getChavesPix()) {
                if (chave.getId().equals(chaveId)) {
                    if (chave.getStatus() != StatusChavePix.SUSPENSA) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "A chave não está suspensa");
                    }
                    chave.ativarChave();
                    contaRepository.save(conta);
                    atividadeService.registrar(adminId, TipoAtividade.REATIVACAO,
                            "Chave " + chave.getChave() + " reativada");
                    return;
                }
            }
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Chave Pix não encontrada");
    }

    @Transactional
    public int reativarTodasDoCpf(String cpf, String adminId) {
        List<ContaBancaria> contas = contaRepository.findAll().stream()
                .filter(c -> cpf.equals(c.getUsuario().getCpf()))
                .toList();

        if (contas.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Nenhum usuário encontrado para este CPF");
        }

        int total = 0;
        for (ContaBancaria conta : contas) {
            for (ChavePix chave : conta.getChavesPix()) {
                if (chave.getStatus() == StatusChavePix.SUSPENSA) {
                    chave.ativarChave();
                    total++;
                }
            }
            contaRepository.save(conta);
        }

        if (total == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Nenhuma chave suspensa para este CPF");
        }

        atividadeService.registrar(adminId, TipoAtividade.REATIVACAO,
                "Chaves suspensas do CPF " + cpf + " reativadas (" + total + ")");
        return total;
    }
}
