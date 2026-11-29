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

    @ManyToOne
    @JoinColumn(name = "origem_conta_id")
    private ContaBancaria origem;

    @ManyToOne
    @JoinColumn(name = "destino_conta_id")
    private ContaBancaria destino;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Column(name = "localizacao", length = 150)
    private String localizacao;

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
        this.status = StatusTransacao.CANCELADA;
    }

    public void estornar() {
        if (this.status != StatusTransacao.CONCLUIDA) {
            throw new StatusInvalidoException("Somente transações concluídas podem ser estornadas!");
        }
        if (this.tipo == TipoTransacao.ESTORNO || this.tipo == TipoTransacao.DEPOSITO) {
            throw new StatusInvalidoException("Este tipo de transação não pode ser estornado!");
        }
        this.status = StatusTransacao.ESTORNADA;
    }
}