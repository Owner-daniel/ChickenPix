package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.StatusChavePix;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoChavePix;
import br.com.chiken_pix_back.chikenpix.enumerations.TipoTransacao;
import br.com.chiken_pix_back.chikenpix.enumerations.StatusTransacao;
import br.com.chiken_pix_back.chikenpix.exception.*;
import br.com.chiken_pix_back.chikenpix.repository.ChavePixRepository;
import br.com.chiken_pix_back.chikenpix.repository.ContaBancariaRepository;
import br.com.chiken_pix_back.chikenpix.repository.TransacaoRepository;
import br.com.chiken_pix_back.chikenpix.repository.UserRepository;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static br.com.chiken_pix_back.chikenpix.model.Usuario.validarCNPJ;
import static br.com.chiken_pix_back.chikenpix.model.Usuario.validarCPF;

@Component
public class Banco {

    private final UserRepository usuarios;
    private final ContaBancariaRepository contas;
    private final ChavePixRepository chaves;
    private final TransacaoRepository transacoes;

    public Banco(UserRepository usuarios,
                 ContaBancariaRepository contas,
                 ChavePixRepository chaves,
                 TransacaoRepository transacoes) {
        this.usuarios = usuarios;
        this.contas = contas;
        this.chaves = chaves;
        this.transacoes = transacoes;
    }

    public Usuario getUsuario(String id) {
        return usuarios.findById(id)
                .orElseThrow(() -> new IdNaoEncontradoException("Error: Usuario não encontrado"));
    }

    public Usuario autenticarUsuario(String email, String senha) {
        if (email == null || email.isBlank() || senha == null || senha.isBlank()) {
            throw new SenhaPixIncorretaException("Error: E-mail ou senha inválidos");
        }
        Usuario usuario = usuarios.findByEmail(email.trim())
                .orElseThrow(() -> new SenhaPixIncorretaException("Error: E-mail ou senha inválidos"));
        if (!senha.equals(usuario.getSenha())) {
            throw new SenhaPixIncorretaException("Error: E-mail ou senha inválidos");
        }
        return usuario;
    }

    public ContaBancaria getConta(String numeroConta) {
        return contas.findById(numeroConta)
                .orElseThrow(() -> new IdNaoEncontradoException("Error: Conta bancária não encontrada."));
    }

    private void addUsuario(Usuario usuario) {
        usuarios.save(usuario);
    }

    public ChavePix consultarChavePix(String chaveDigitada) {
        ChavePix chavePix = encontrarChave(chaveDigitada)
                .orElseThrow(() -> new ChaveNaoEncontradaException("Chave Pix não encontrada"));
        if (chavePix.getStatus() == StatusChavePix.SUSPENSA) {
            throw new ChaveSuspensaException("Chave Pix suspensa");
        }
        return chavePix;
    }

    private Optional<ChavePix> encontrarChave(String chaveDigitada) {
        String bruta = chaveDigitada == null ? "" : chaveDigitada.trim();
        for (String candidata : List.of(
                bruta,
                bruta.toLowerCase(),
                bruta.replaceAll("[\\s()\\-./]", ""))) {
            Optional<ChavePix> achada = chaves.findByChave(candidata);
            if (achada.isPresent()) return achada;
        }
        return Optional.empty();
    }

    public ContaBancaria buscarConta(String chave) {
        return consultarChavePix(chave).getContaBancaria();
    }

    public void bloquearContaPorFraude(String numeroConta) {
        ContaBancaria conta = getConta(numeroConta);
        conta.bloquearPorSuspeitaDeFraude();
        contas.save(conta);
    }

    @Transactional
    public ContaBancaria desbloquearConta(String numeroConta) {
        ContaBancaria conta = getConta(numeroConta);
        conta.desbloquear();
        return contas.save(conta);
    }

    public void removerUsuario(String id) {
        getUsuario(id);
        usuarios.deleteById(id);
    }

    @Transactional
    public Usuario atualizarUsuario(String id, String nome, String email, String senha, String telefone) {
        Usuario usuario = getUsuario(id);
        usuario.atualizarNome(nome);
        usuario.atualizarEmail(email);
        usuario.atualizarSenha(senha);
        if (telefone != null && !telefone.isBlank()) {
            Usuario.validarTelefone(telefone);
            usuario.setTelefone(telefone.trim());
        }
        return usuarios.save(usuario);
    }

    @Transactional
    public void contaCreditar(String numeroConta, BigDecimal valor) {
        ContaBancaria conta = getConta(numeroConta);
        conta.creditar(valor);
    }

    @Transactional(noRollbackFor = {
            SenhaPixIncorretaException.class,
            ContaBloqueadaSuspeitaFraudeException.class
    })
    public void contaDebitar(String numeroConta, BigDecimal valor, String senha) {
        ContaBancaria conta = getConta(numeroConta);
        conta.validarSenha(senha);
        conta.debitar(valor);
    }

    @Transactional
    public ContaBancaria alterarLimiteDiario(String numeroConta, BigDecimal novoLimite) {
        ContaBancaria conta = getConta(numeroConta);
        conta.alterarLimiteDiario(novoLimite);
        return contas.save(conta);
    }

    @Transactional
    public ContaBancaria definirLimiteDiario(String numeroConta, BigDecimal novoLimite) {
        ContaBancaria conta = getConta(numeroConta);
        conta.alterarLimiteDiario(novoLimite);
        return contas.save(conta);
    }

    public Usuario cadastrarUsuario(String nome, String email, String cpf, String senha, String cnpj, String telefone) {
        Usuario.validarNome(nome);
        Usuario.validarEmail(email);
        Usuario.validarSenha(senha);

        String cpfValidado = null;
        String cnpjValidado = null;

        if (cpf != null && !cpf.isBlank() && cnpj != null && !cnpj.isBlank()) {
            throw new CPFInvalidoException("Erro: Você não pode preencher CPF e CNPJ ao mesmo tempo.");
        }
        if ((cpf == null || cpf.isBlank()) && (cnpj == null || cnpj.isBlank())) {
            throw new CPFInvalidoException("Erro: É necessário informar o CPF ou o CNPJ.");
        }
        if (cpf != null && !cpf.isBlank()) {
            validarCPF(cpf);
            cpfValidado = cpf.trim();
        } else {
            validarCNPJ(cnpj);
            cnpjValidado = cnpj.trim();
        }

        Usuario usuario = new Usuario(nome, email, cpfValidado, senha, cnpjValidado, telefone);
        addUsuario(usuario);
        return usuario;
    }

    @Transactional
    public ChavePix cadastrarChavePix(TipoChavePix tipo, String chave, String numConta) {
        if (tipo == null) {
            throw new ChavePixInvalidaException("Tipo de Chave Pix inválida tente outro tipo.");
        }
        ContaBancaria conta = getConta(numConta);

        if (tipo != TipoChavePix.ALEATORIA) {
            String chaveNormalizada = ChavePixValidation.validar(tipo, chave);
            if (chaves.findByChave(chaveNormalizada).isPresent()) {
                throw new ChavePixJaCadastradaException("Error: Chave Pix já cadastrada em outra conta.");
            }
        }
        return conta.addChavePix(tipo, chave);
    }

    @Transactional
    public TipoChavePix removerChavePix(TipoChavePix tipo, String numConta) {
        ContaBancaria conta = getConta(numConta);
        conta.rmChavePix(tipo);
        return tipo;
    }

    public void suspenderChavePix(String numeroConta, TipoChavePix tipo) {
        ContaBancaria conta = getConta(numeroConta);
        ChavePix chave = conta.buscarChavePix(tipo);
        chave.suspenderChave();
        chaves.save(chave);
    }

    @Transactional
    public void reativarChavePix(String numeroConta, TipoChavePix tipo) {
        ContaBancaria conta = getConta(numeroConta);
        ChavePix chave = conta.buscarChavePix(tipo);
        if (chave == null) {
            throw new ChaveNaoEncontradaException("Error: Chave Pix não encontrada.");
        }
        chave.ativarChave();
        chaves.save(chave);
    }

    public void addTransacao(Transacao transacao) {
        transacoes.save(transacao);
    }

    public Transacao buscarTransacao(String id) {
        return transacoes.findById(id)
                .orElseThrow(() ->
                        new IdNaoEncontradoException(
                                "Transação não encontrada"
                        ));
    }

    public void cancelarTransacao(String id) {
        Transacao transacao = buscarTransacao(id);

        transacao.cancelar();

        transacoes.save(transacao);
    }

    @Transactional(noRollbackFor = {
            SenhaPixIncorretaException.class,
            ContaBloqueadaSuspeitaFraudeException.class
    })
    // 1. Pix imediato: valida status PENDENTE, valida senha e efetiva
    public Transacao concluirTransacao(String id, String senha) {
        Transacao transacao = buscarTransacao(id);

        if (transacao.getStatus() != StatusTransacao.PENDENTE) {
            throw new StatusInvalidoException("Somente transações pendentes podem ser concluídas!");
        }

        transacao.getOrigem().validarSenha(senha);
        return efetivarMovimentacao(transacao);
    }

    // 2. Pix agendado (chamado pelo @Scheduled): valida status AGENDADA e efetiva sem pedir senha
    @Transactional
    public Transacao executarTransacaoAgendada(String id) {
        Transacao transacao = buscarTransacao(id);

        if (transacao.getStatus() != StatusTransacao.AGENDADA) {
            throw new StatusInvalidoException("Somente transações agendadas podem ser executadas!");
        }

        return efetivarMovimentacao(transacao);
    }

    // 3. Lógica comum de débito/crédito e conclusão
    private Transacao efetivarMovimentacao(Transacao transacao) {
        ContaBancaria origem = transacao.getOrigem();
        ContaBancaria destino = transacao.getDestino();
        BigDecimal valor = transacao.getValor();

        destino.creditar(valor);
        origem.registrarUsoLimiteDiario(valor);
        origem.debitar(valor);

        transacao.concluir(); // Lembre-se: Transacao.concluir() deve aceitar PENDENTE ou AGENDADA
        return transacoes.save(transacao);
    }

    @Transactional
    public void marcarTransacaoFalhada(String id) {
        Transacao transacao = buscarTransacao(id);
        transacao.falhar();
        transacoes.save(transacao);
    }

    @Transactional
    public Transacao estornarTransacao(String transacaoId) {
        Transacao original = transacoes.findById(transacaoId)
                .orElseThrow(() -> new IllegalArgumentException("Error: Transação não encontrada."));

        ContaBancaria pagadorOriginal = original.getOrigem();
        ContaBancaria recebedorOriginal = original.getDestino();

        if (pagadorOriginal == null || recebedorOriginal == null) {
            throw new IllegalArgumentException("Error: Transação inválida para estorno.");
        }

        // Valida status antes de movimentar saldos
        original.estornar();

        // Devolve o dinheiro: debita de quem recebeu e credita em quem enviou
        recebedorOriginal.debitar(original.getValor());
        pagadorOriginal.creditar(original.getValor());

        Transacao registroEstorno = new Transacao(
                recebedorOriginal,
                pagadorOriginal,
                original.getValor(),
                TipoTransacao.ESTORNO
        );
        registroEstorno.concluir();

        contas.save(recebedorOriginal);
        contas.save(pagadorOriginal);
        transacoes.save(original);
        return transacoes.save(registroEstorno);
    }

    public List<Transacao> listarTransacoes() {
        return transacoes.findAll();
    }

    public List<Transacao> filtrarTransacoesPorData(LocalDateTime inicio, LocalDateTime fim) {
        if (inicio.isAfter(fim)) {
            throw new IllegalArgumentException("Data inicial não pode ser depois da data final.");
        }
        return transacoes.findByDataHoraBetween(inicio, fim);
    }

    public boolean visivelPara(Transacao t, String numeroConta) {
        boolean ehOrigem = t.getOrigem() != null
                && numeroConta.equals(t.getOrigem().getNumeroConta());
        if (ehOrigem) return true;
        return t.getStatus() != StatusTransacao.CANCELADA
                && t.getStatus() != StatusTransacao.PENDENTE;
    }

    public List<Transacao> consultarNotificacoes(String numeroConta) {
        getConta(numeroConta);
        return transacoes
                .findByOrigem_NumeroContaOrDestino_NumeroContaOrderByDataHoraDesc(numeroConta, numeroConta)
                .stream()
                .filter(t -> visivelPara(t, numeroConta))
                .toList();
    }

    public List<Transacao> gerarRelatorioPorUsuario(ContaBancaria conta) {
        if (conta == null) {
            throw new IllegalArgumentException("Error: Conta não pode ser nula.");
        }
        return transacoes.findByOrigemOrDestinoOrderByDataHoraDesc(conta, conta).stream()
                .filter(t -> visivelPara(t, conta.getNumeroConta()))
                .toList();
    }

    public List<Transacao> gerarRelatorioPorPeriodo(ContaBancaria conta, LocalDateTime inicio, LocalDateTime fim) {
        if (conta == null || inicio == null || fim == null) {
            throw new IllegalArgumentException("Error: Parâmetros de busca por período não podem ser nulos.");
        }
        return transacoes.findByOrigemOrDestinoAndDataHoraBetween(conta, conta, inicio, fim).stream()
                .filter(t -> visivelPara(t, conta.getNumeroConta()))
                .toList();
    }
}