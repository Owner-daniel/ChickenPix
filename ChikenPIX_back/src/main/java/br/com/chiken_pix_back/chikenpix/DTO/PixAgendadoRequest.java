package br.com.chiken_pix_back.chikenpix.DTO;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class PixAgendadoRequest extends PixRequest {
    private LocalDateTime dataAgendamento;
}