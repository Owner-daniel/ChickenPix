package br.com.chiken_pix_back.chikenpix.utils;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class GeradorContaComprehensiveTest {
    @Test void geraNumeroNoFormatoEsperado() {
        assertTrue(GeradorConta.gerarNumeroConta().matches("\\d{6}-\\d"));
    }
    @Test void geraNumerosDentroDaFaixaDeSeisDigitos() {
        for(int i=0;i<500;i++) {
            String[] partes=GeradorConta.gerarNumeroConta().split("-");
            int base=Integer.parseInt(partes[0]);
            assertTrue(base>=100000 && base<=999999);
        }
    }
    @Test void digitoVerificadorCorrespondeAoAlgoritmo() {
        for(int i=0;i<100;i++) {
            String[] partes=GeradorConta.gerarNumeroConta().split("-");
            int numero=Integer.parseInt(partes[0]);
            int soma=0,peso=2,restante=numero;
            while(restante>0){soma+=(restante%10)*peso;restante/=10;peso++;}
            int dv=11-(soma%11); if(dv>=10)dv=0;
            assertEquals(dv,Integer.parseInt(partes[1]));
        }
    }
}
