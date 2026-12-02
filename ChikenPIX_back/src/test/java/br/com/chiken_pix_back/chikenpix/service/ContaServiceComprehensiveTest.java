package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.model.Banco;
import br.com.chiken_pix_back.chikenpix.model.ContaBancaria;
import br.com.chiken_pix_back.chikenpix.exception.IdNaoEncontradoException;
import br.com.chiken_pix_back.chikenpix.repository.*;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;

class ContaServiceComprehensiveTest {
    static class BancoFake extends Banco {
        private final ContaBancaria conta;
        BancoFake(ContaBancaria conta){super(null,null,null,null);this.conta=conta;}
        @Override public ContaBancaria getConta(String numero){
            if(conta.getNumeroConta().equals(numero)) return conta;
            throw new IdNaoEncontradoException("não encontrada");
        }
    }
    @Test void consultaSaldoDaConta() {
        ContaBancaria c=new ContaBancaria("conta-1"); c.creditar(new BigDecimal("123.45"));
        assertEquals(new BigDecimal("123.45"),new ContaService(new BancoFake(c)).consultarSaldo("conta-1"));
    }
    @Test void propagaErroQuandoContaNaoExiste() {
        ContaBancaria c=new ContaBancaria("conta-1");
        assertThrows(IdNaoEncontradoException.class,() -> new ContaService(new BancoFake(c)).consultarSaldo("outra"));
    }
    @Test void consultaSaldoZero() {
        ContaBancaria c=new ContaBancaria("conta-1");
        assertEquals(BigDecimal.ZERO,new ContaService(new BancoFake(c)).consultarSaldo("conta-1"));
    }
}
