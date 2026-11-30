package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.CanalNotificacao;
import br.com.chiken_pix_back.chikenpix.enumerations.StatusNotificacao;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Entity
@Table(name = "notificacoes")
public class Notificacao {

    @Id
    private String id;

    @Column(name = "transacao_id")
    private String transacaoId;

    @Enumerated(EnumType.STRING)
    private CanalNotificacao canal;

    private String destino;
    private String mensagem;

    @Enumerated(EnumType.STRING)
    private StatusNotificacao status;

    private int tentativas;
    private String erro;

    @Column(name = "criada_em")
    private LocalDateTime criadaEm;

    @Column(name = "ultima_tentativa")
    private LocalDateTime ultimaTentativa;

    protected Notificacao() {}

    public Notificacao(String transacaoId, CanalNotificacao canal, String destino, String mensagem) {
        this.id = UUID.randomUUID().toString();
        this.transacaoId = transacaoId;
        this.canal = canal;
        this.destino = destino;
        this.mensagem = mensagem;
        this.status = StatusNotificacao.PENDENTE;
        this.tentativas = 0;
        this.criadaEm = LocalDateTime.now();
    }

    public void registrarEnvio() {
        this.tentativas++;
        this.ultimaTentativa = LocalDateTime.now();
        this.erro = null;
        this.status = StatusNotificacao.ENVIADA;
    }

    public void registrarFalha(String motivo, int maxTentativas) {
        this.tentativas++;
        this.ultimaTentativa = LocalDateTime.now();
        this.erro = motivo;
        if (this.tentativas >= maxTentativas) {
            this.status = StatusNotificacao.FALHADA;
        }
    }
}