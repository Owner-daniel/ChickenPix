package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.TipoChavePix;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ChavePixValidationComprehensiveTest {
    @Test void validaCpfComMascaraENormaliza() {
        assertEquals("12345678901",ChavePixValidation.validar(TipoChavePix.CPF,"123.456.789-01"));
    }
    @Test void validaCpfSemMascara() {
        assertEquals("12345678901",ChavePixValidation.validar(TipoChavePix.CPF,"12345678901"));
    }
    @Test void rejeitaCpfCurto() { assertThrows(RuntimeException.class,() -> ChavePixValidation.validar(TipoChavePix.CPF,"1234567890")); }
    @Test void rejeitaCpfComLetras() { assertThrows(RuntimeException.class,() -> ChavePixValidation.validar(TipoChavePix.CPF,"123abc78901")); }
    @Test void validaCnpjComMascaraENormaliza() {
        assertEquals("12345678000199",ChavePixValidation.validar(TipoChavePix.CNPJ,"12.345.678/0001-99"));
    }
    @Test void rejeitaCnpjComQuantidadeIncorreta() {
        assertThrows(RuntimeException.class,() -> ChavePixValidation.validar(TipoChavePix.CNPJ,"123456789"));
    }
    @Test void validaEmailNormalizado() {
        assertEquals("user.name+pix@example.com",ChavePixValidation.validar(TipoChavePix.EMAIL," User.Name+Pix@Example.COM "));
    }
    @Test void rejeitaEmailSemArroba() {
        assertThrows(RuntimeException.class,() -> ChavePixValidation.validar(TipoChavePix.EMAIL,"usuario.example.com"));
    }
    @Test void rejeitaEmailSemDominioCompleto() {
        assertThrows(RuntimeException.class,() -> ChavePixValidation.validar(TipoChavePix.EMAIL,"usuario@localhost"));
    }
    @Test void validaTelefoneComMascara() {
        assertEquals("85999998888",ChavePixValidation.validar(TipoChavePix.TELEFONE,"(85) 99999-8888"));
    }
    @Test void validaTelefoneComCodigoPais() {
        assertEquals("+5585999998888",ChavePixValidation.validar(TipoChavePix.TELEFONE,"+55 (85) 99999-8888"));
    }
    @Test void rejeitaTelefoneCurto() {
        assertThrows(RuntimeException.class,() -> ChavePixValidation.validar(TipoChavePix.TELEFONE,"9999-8888"));
    }
    @Test void rejeitaValorNuloOuVazio() {
        assertAll(() -> assertThrows(IllegalArgumentException.class,() -> ChavePixValidation.validar(TipoChavePix.EMAIL,null)),
                () -> assertThrows(IllegalArgumentException.class,() -> ChavePixValidation.validar(TipoChavePix.EMAIL,"  ")));
    }
    @Test void chaveAleatoriaNaoDeveSerValidadaManualmente() {
        assertThrows(IllegalStateException.class,() -> ChavePixValidation.validar(TipoChavePix.ALEATORIA,"qualquer"));
    }
}
