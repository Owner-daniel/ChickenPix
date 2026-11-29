package br.com.chiken_pix_back.chikenpix.enumerations;

public enum StatusNotificacao {
    PENDENTE,   // aguardando envio (ou reenvio)
    ENVIADA,
    FALHADA     // estourou as tentativas
}