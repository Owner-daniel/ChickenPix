package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusTransacao;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoTransacao;
import br.com.chiken_pix_back.chikenpix.exception.StatusInvalidoException;
import jakarta.persistence.*;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Entity
@Table(name = "transacoes")
public class Transacao {

    @Id
    private String id;

    private BigDecimal valor;

    @Enumerated(EnumType.STRING)
    private TipoTransacao tipo;

    @Enumerated(EnumType.STRING)
    private StatusTransacao status;

    @Column(name = "data_hora")
    private LocalDateTime dataHora;

    @Column(name = "data_agendamento")
    private LocalDateTime dataAgendamento;

    @ManyToOne
    @JoinColumn(name = "origem_conta_id")
    private ContaBancaria origem;

    @ManyToOne
    @JoinColumn(name = "destino_conta_id")
    private ContaBancaria destino;

    protected Transacao() {}

    public Transacao(ContaBancaria origem, ContaBancaria destino, BigDecimal valor, TipoTransacao tipo) {
        this.id = UUID.randomUUID().toString();
        this.origem = origem;
        this.destino = destino;
        this.valor = valor;
        this.tipo = tipo;
        this.status = StatusTransacao.PENDENTE;
        this.dataHora = LocalDateTime.now();
    }

    public static Transacao agendada(ContaBancaria origem, ContaBancaria destino,
                                     BigDecimal valor, LocalDateTime dataAgendamento) {
        Transacao t = new Transacao(origem, destino, valor, TipoTransacao.PIX_ENVIADO);
        t.status = StatusTransacao.AGENDADA;
        t.dataAgendamento = dataAgendamento;
        return t;
    }

    public void concluir() {
        if (this.status != StatusTransacao.PENDENTE) {
            throw new StatusInvalidoException(
                    "Somente transações pendentes podem ser concluídas!"
            );
        }

        this.status = StatusTransacao.CONCLUIDA;
    }

    public void cancelar() {
        if (this.status != StatusTransacao.PENDENTE) {
            throw new StatusInvalidoException("Somente transações pendentes podem ser canceladas!");
        }
        if (this.status != StatusTransacao.PENDENTE && this.status != StatusTransacao.AGENDADA) {
            throw new StatusInvalidoException("Somente transações pendentes ou agendadas podem ser canceladas!");
        }
        this.status = StatusTransacao.CANCELADA;
    }
}