package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusContestacao;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Entity
@Table(name = "contestacoes_pix")
public class ContestacaoPix {

    @Id
    private String id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "transacao_id", nullable = false)
    private Transacao transacao;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Column(length = 500)
    private String motivo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusContestacao status;

    @Column(name = "data_pedido", nullable = false)
    private LocalDateTime dataPedido;

    protected ContestacaoPix() {}

    public ContestacaoPix(Transacao transacao, Usuario usuario, String motivo) {
        this.id = UUID.randomUUID().toString();
        this.transacao = transacao;
        this.usuario = usuario;
        this.motivo = motivo;
        this.status = StatusContestacao.PENDENTE;
        this.dataPedido = LocalDateTime.now();
    }

    public boolean estaPendente() {
        return this.status == StatusContestacao.PENDENTE;
    }

    public void aceitar() {
        if (!estaPendente()) {
            throw new IllegalStateException("Contestação já foi processada");
        }
        this.status = StatusContestacao.ACEITA;
    }

    public void negar() {
        if (!estaPendente()) {
            throw new IllegalStateException("Contestação já foi processada");
        }
        this.status = StatusContestacao.NEGADA;
    }
}