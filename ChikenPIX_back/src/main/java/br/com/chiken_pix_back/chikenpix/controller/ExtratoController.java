package br.com.chiken_pix_back.chikenpix.controller;

import br.com.chiken_pix_back.chikenpix.DTO.FrontIntegrationDTOs.NotificacaoTransacaoResponse;
import br.com.chiken_pix_back.chikenpix.model.Banco;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/extrato")
public class ExtratoController {

    private final Banco banco;

    public ExtratoController(Banco banco) {
        this.banco = banco;
    }

    // GET /extrato/{numeroConta}
    @GetMapping("/{numeroConta}")
    public List<NotificacaoTransacaoResponse> extrato(@PathVariable String numeroConta) {
        return banco.consultarNotificacoes(numeroConta)
                .stream()
                .map(t -> NotificacaoTransacaoResponse.from(t, numeroConta))
                .toList();
    }
}
