package br.com.chiken_pix_back.chikenpix.exception;

import br.com.caelum.stella.tinytype.CPF;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {


    @ExceptionHandler(ChaveNaoEncontradaException.class)
    public ResponseEntity<String> tratarChaveNaoEncontrada(ChaveNaoEncontradaException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(ChavePixInvalidaException.class)
    public ResponseEntity<String> tratarChavePixInvalida(ChavePixInvalidaException exception) {
        return ResponseEntity
                .status(HttpStatus.NON_AUTHORITATIVE_INFORMATION)
                .body(exception.getMessage());
    }

    @ExceptionHandler(ValorPixInvalidoException.class)
    public ResponseEntity<String> tratarValorPixInvalido(ValorPixInvalidoException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(ChavePixJaCadastradaException.class)
    public ResponseEntity<String> tratarChavePixJaCadastrada(ChavePixJaCadastradaException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(SenhaInvalidaException.class)
    public ResponseEntity<String> tratarSenhaInvalida(SenhaInvalidaException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(EmailInvalidoException.class)
    public ResponseEntity<String> tratarEmailInvalido(EmailInvalidoException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(NomeInvalidoException.class)
    public ResponseEntity<String> tratarNomeInvalido(NomeInvalidoException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(CPFInvalidoException.class)
    public ResponseEntity<String> tratarCPFInvalido(CPFInvalidoException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(IdNaoEncontradoException.class)
    public ResponseEntity<String> tratarIdNaoEncontrado(IdNaoEncontradoException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(SaldoInsuficienteException.class)
    public ResponseEntity<String> tratarSaldoInsuficiente(SaldoInsuficienteException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(ContaDesativadaException.class)
    public ResponseEntity<String> tratarContaDesativada(ContaDesativadaException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(AleatoriaInvalidaException.class)
    public ResponseEntity<String> tratarAleatoriaInvalida(AleatoriaInvalidaException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(StatusInvalidoException.class)
    public ResponseEntity<String> tratarStatusInvalido(StatusInvalidoException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(ContaBloqueadaSuspeitaFraudeException.class)
    public ResponseEntity<String> ContaBloqueadaSuspeitaFraude(ContaBloqueadaSuspeitaFraudeException exception) {
        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(exception.getMessage());
    }

    @ExceptionHandler(SenhaPixIncorretaException.class)
    public ResponseEntity<String> SenhaPixIncorreta(SenhaPixIncorretaException exception) {
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(exception.getMessage());
    }

    @ExceptionHandler({
            CNPJInvalidoException.class,
            TelefoneInvalidoException.class,
            SaldoNaoSuficienteException.class,
            SaldoNaoZeradoException.class,
            ContaNaoBloqueadaException.class,
            IllegalArgumentException.class
    })
    public ResponseEntity<String> tratarValidacoesGerais(RuntimeException exception) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(exception.getMessage());
    }

    @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
    public ResponseEntity<String> tratarDuplicidadeBanco() {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body("Error: Registro duplicado (e-mail, CPF, CNPJ ou chave Pix já cadastrado).");
    }

    @ExceptionHandler(ChaveSuspensaException.class)
    public ResponseEntity<String> tratarChaveSuspensa() {
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body("Error: A chave pix informada está suspensa.");
    }

    @ExceptionHandler(ChaveAtivaException.class)
    public ResponseEntity<String> tratarChaveAtiva() {
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body("Error: Somenete chaves suspensas podem ser reativadas.");
    }
}
