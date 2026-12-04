package br.com.chiken_pix_back.chikenpix.service;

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

    public ChavePixAdminService(ContaBancariaRepository contaRepository) {
        this.contaRepository = contaRepository;
    }

    @Transactional(readOnly = true)
    public List<ContaBancaria> listarContas() {
        return contaRepository.findAll();
    }

    @Transactional
    public void suspenderChave(Long chaveId) {
        for (ContaBancaria conta : contaRepository.findAll()) {
            for (ChavePix chave : conta.getChavesPix()) {
                if (chave.getId().equals(chaveId)) {
                    chave.suspenderChave();
                    contaRepository.save(conta);
                    return;
                }
            }
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Chave Pix não encontrada");
    }

    @Transactional
    public int suspenderTodasDoCpf(String cpf) {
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
        return total;
    }
}