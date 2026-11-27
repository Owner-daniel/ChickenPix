package br.com.chiken_pix_back.chikenpix.service;

import br.com.chiken_pix_back.chikenpix.exception.*;
import io.micrometer.core.instrument.*;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.concurrent.atomic.AtomicInteger;

@Aspect
@Component
public class PixMetricsAspect {

    private final MeterRegistry registry;
    private final Timer timer;
    private final DistributionSummary valores;
    private final AtomicInteger emAndamento;

    public PixMetricsAspect(MeterRegistry registry) {
        this.registry = registry;
        this.timer = Timer.builder("pix_duracao_segundos")
                .publishPercentileHistogram().register(registry);
        this.valores = DistributionSummary.builder("pix_valor_transacao_reais")
                .serviceLevelObjectives(10, 50, 100, 500, 1000, 5000)
                .register(registry);
        this.emAndamento = registry.gauge("pix_transacoes_em_andamento", new AtomicInteger(0));
    }

    @Around("execution(* br.com.chiken_pix_back.chikenpix.service.PixService.realizarPix(..))")
    public Object medir(ProceedingJoinPoint pjp) throws Throwable {
        Object[] args = pjp.getArgs();
        String tipo = tipoChave((String) args[1]);
        BigDecimal valor = (BigDecimal) args[2];

        Timer.Sample sample = Timer.start(registry);
        emAndamento.incrementAndGet();
        String status = "erro";
        try {
            Object resultado = pjp.proceed();
            status = "sucesso";
            if (valor != null) {
                valores.record(valor.doubleValue());
                registry.counter("pix_valor_total_reais", "tipo_chave", tipo)
                        .increment(valor.doubleValue());
            }
            return resultado;
        } catch (SenhaPixIncorretaException e) {
            status = "senha_incorreta"; throw e;
        } catch (ContaBloqueadaSuspeitaFraudeException e) {
            status = "bloqueada_fraude"; throw e;
        } catch (ValorPixInvalidoException e) {
            status = "valor_invalido"; throw e;
        } catch (ChaveNaoEncontradaException e) {
            status = "chave_nao_encontrada"; throw e;
        } finally {
            sample.stop(timer);
            emAndamento.decrementAndGet();
            registry.counter("pix_transacoes_total", "status", status, "tipo_chave", tipo)
                    .increment();
        }
    }

    private String tipoChave(String chave) {
        if (chave == null) return "desconhecida";
        if (chave.contains("@")) return "email";
        if (chave.matches("\\d{11}")) return "cpf_ou_telefone";
        if (chave.matches("\\d{14}")) return "cnpj";
        return "aleatoria";
    }
}