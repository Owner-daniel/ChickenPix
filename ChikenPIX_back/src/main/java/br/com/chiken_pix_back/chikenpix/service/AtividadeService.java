package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.TipoAtividade;
import br.com.chiken_pix_back.chikenpix.model.Atividade;
import br.com.chiken_pix_back.chikenpix.model.Usuario;
import br.com.chiken_pix_back.chikenpix.repository.AtividadeRepository;
import br.com.chiken_pix_back.chikenpix.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AtividadeService {

    private final AtividadeRepository atividadeRepository;
    private final UserRepository userRepository;

    public AtividadeService(AtividadeRepository atividadeRepository, UserRepository userRepository) {
        this.atividadeRepository = atividadeRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void registrar(String usuarioId, TipoAtividade tipo, String descricao) {
        userRepository.findById(usuarioId).ifPresent(usuario ->
                atividadeRepository.save(new Atividade(usuario, tipo, descricao)));
    }

    @Transactional(readOnly = true)
    public List<Atividade> listarTodas() {
        return atividadeRepository.findAllByOrderByDataHoraAsc();
    }
}