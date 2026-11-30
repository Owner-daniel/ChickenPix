package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusChavePix;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoChavePix;
import br.com.chiken_pix_back.chikenpix.exception.ChaveAtivaException;
import jakarta.persistence.*;
import lombok.Getter;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "chaves_pix")
public class ChavePix {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Getter
    private Long id;

    @Column(name = "tipo")
    @Enumerated(EnumType.STRING)
    @Getter
    private TipoChavePix tipoChave;

    @Column(name = "chave")
    @Getter
    private String chave;

    @ManyToOne
    @JoinColumn(name = "conta_id")
    @Getter
    @JsonIgnore
    private ContaBancaria contaBancaria;

    @Enumerated(EnumType.STRING)
    @Getter
    private StatusChavePix status;

    protected ChavePix() {}

    public ChavePix(TipoChavePix tipoChave, String chave, ContaBancaria contaBancaria) {
        this.tipoChave = tipoChave;
        this.chave = chave;
        this.contaBancaria = contaBancaria;
        // sem gerar id manualmente — o banco gera sozinho (BIGSERIAL)
        this.status = StatusChavePix.ATIVA;
    }

    public void suspenderChave(){
        this.status = StatusChavePix.SUSPENSA;
    }

    public void ativarChave(){
        if (this.status == StatusChavePix.ATIVA){
            throw new ChaveAtivaException("Error: Somenete chaves suspensas podem ser reativadas.");
        }
        this.status = StatusChavePix.ATIVA;
    }
}