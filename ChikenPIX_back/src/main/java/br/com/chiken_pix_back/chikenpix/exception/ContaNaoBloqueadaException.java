package br.com.chiken_pix_back.chikenpix.exception;

public class ContaNaoBloqueadaException extends RuntimeException {
    public ContaNaoBloqueadaException(String msg) {
        super(msg);
    }
}