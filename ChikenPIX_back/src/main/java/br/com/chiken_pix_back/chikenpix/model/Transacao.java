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

    public static Transacao agendada(ContaBancaria origem, ContaBancaria destino,
                                     BigDecimal valor, LocalDateTime dataAgendamento) {
        Transacao t = new Transacao(origem, destino, valor, TipoTransacao.PIX_ENVIADO);
        t.status = StatusTransacao.AGENDADA;
        t.dataAgendamento = dataAgendamento;
        return t;
    }

    public LocalDateTime getDataExibicao() {
        return dataAgendamento != null ? dataAgendamento : dataHora;
    }

    public void concluir() {
        if (this.status != StatusTransacao.PENDENTE && this.status != StatusTransacao.AGENDADA) {
            throw new StatusInvalidoException(
                    "Somente transações pendentes ou agendadas podem ser concluídas!"
            );
        }

        this.status = StatusTransacao.CONCLUIDA;
    }

    public void cancelar() {
        if (this.status != StatusTransacao.PENDENTE && this.status != StatusTransacao.AGENDADA) {
            throw new StatusInvalidoException("Somente transações pendentes ou agendadas podem ser canceladas!");
        }
        this.status = StatusTransacao.CANCELADA;
    }

    public void iniciarExecucao() {
        if (this.status != StatusTransacao.AGENDADA) {
            throw new StatusInvalidoException("Somente transações agendadas podem ser executadas!");
        }
        this.status = StatusTransacao.PENDENTE;
    }

    public void falhar() {
        if (this.status != StatusTransacao.PENDENTE && this.status != StatusTransacao.AGENDADA) {
            throw new StatusInvalidoException("Somente transações pendentes ou agendadas podem falhar!");
        }
        this.status = StatusTransacao.FALHADA;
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

    public void registrarLocalizacao(Double latitude, Double longitude, String localizacao) {
        if (latitude != null && (latitude < -90.0 || latitude > 90.0)) {
            throw new IllegalArgumentException("Error: Latitude inválida (deve estar entre -90 e 90).");
        }
        if (longitude != null && (longitude < -180.0 || longitude > 180.0)) {
            throw new IllegalArgumentException("Error: Longitude inválida (deve estar entre -180 e 180).");
        }
        this.latitude = latitude;
        this.longitude = longitude;
        this.localizacao = (localizacao != null && !localizacao.isBlank()) ? localizacao.trim() : null;
    }
}