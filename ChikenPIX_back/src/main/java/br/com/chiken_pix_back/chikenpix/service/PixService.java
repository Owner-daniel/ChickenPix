package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.enumerations.TipoAtividade;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoTransacao;
import br.com.chiken_pix_back.chikenpix.exception.ChaveNaoEncontradaException;
import br.com.chiken_pix_back.chikenpix.exception.SaldoInsuficienteException;
import br.com.chiken_pix_back.chikenpix.exception.ValorPixInvalidoException;
import br.com.chiken_pix_back.chikenpix.exception.ContaBloqueadaSuspeitaFraudeException;
import br.com.chiken_pix_back.chikenpix.exception.SenhaPixIncorretaException;
import br.com.chiken_pix_back.chikenpix.model.Banco;
import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.model.Transacao;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
public class PixService {

    private final Banco banco;
    private final AtividadeService atividadeService;

    public PixService(Banco banco, AtividadeService atividadeService) {
        this.banco = banco;
        this.atividadeService = atividadeService;
    }

    public void realizarPix(
            ContaBancaria origem,
            String chaveDestino,
            BigDecimal valor,
            String senha
    ) {
        realizarPix(origem != null ? origem.getNumeroConta() : null, chaveDestino, valor, senha);
    }

    public Transacao realizarPix(
            String numeroContaOrigem,
            String chaveDestino,
            BigDecimal valor,
            String senha
    ) {
        return realizarPix(numeroContaOrigem, chaveDestino, valor, senha, null, null, null);
    }

    @Transactional
    public Transacao realizarPix(
            String numeroContaOrigem,
            String chaveDestino,
            BigDecimal valor,
            String senha,
            Double latitude,
            Double longitude,
            String localizacao
    ) {
        ContaBancaria origem = banco.getConta(numeroContaOrigem);

        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ValorPixInvalidoException("Error: Valor inválido para realizar Pix.");
        }

        ContaBancaria destino = banco.buscarConta(chaveDestino);

        if (destino == null) {
            throw new ChaveNaoEncontradaException("Error: Chave Pix não encontrada.");
        }
        if (origem.getNumeroConta().equals(destino.getNumeroConta())) {
            throw new IllegalArgumentException("Error: Não é possível enviar Pix para a própria conta.");
        }
        // falha cedo: o usuário vê "saldo insuficiente" ao clicar em Enviar, antes de digitar a senha
        if (origem.getSaldo().compareTo(valor) < 0) {
            throw new SaldoInsuficienteException("Error: Saldo insuficiente para realizar Pix.");
        }

        Transacao transacao = new Transacao(
                origem,
                destino,
                valor,
                TipoTransacao.PIX_ENVIADO
        );
        transacao.registrarLocalizacao(latitude, longitude, localizacao);

        banco.addTransacao(transacao);

        atividadeService.registrar(
                origem.getUsuario().getId(),
                TipoAtividade.TRANSFERENCIA,
                "Pix de R$ " + valor + " criado para a conta " + destino.getNumeroConta()
        );

        return transacao;
    }

    @Transactional(noRollbackFor = {
            SenhaPixIncorretaException.class,
            ContaBloqueadaSuspeitaFraudeException.class
    })
    public Transacao agendarPix(
            String numeroContaOrigem,
            String chaveDestino,
            BigDecimal valor,
            String senha,
            LocalDateTime dataAgendamento
    ) {
        ContaBancaria origem = banco.getConta(numeroContaOrigem);
        origem.validarSenha(senha);

        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ValorPixInvalidoException("Error: Valor inválido para agendar Pix.");
        }
        if (dataAgendamento == null || !dataAgendamento.isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Error: A data de agendamento deve ser futura.");
        }

        ContaBancaria destino = banco.buscarConta(chaveDestino);
        if (destino == null) {
            throw new ChaveNaoEncontradaException("Error: Chave Pix não encontrada.");
        }

        Transacao transacao = Transacao.agendada(origem, destino, valor, dataAgendamento);
        banco.addTransacao(transacao);

        atividadeService.registrar(
                origem.getUsuario().getId(),
                TipoAtividade.TRANSFERENCIA,
                "Pix agendado de R$ " + valor + " para " + dataAgendamento
        );

        return transacao;
    }
}