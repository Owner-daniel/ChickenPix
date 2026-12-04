package br.com.chiken_pix_back.chikenpix.model;

import br.com.chiken_pix_back.chikenpix.enumerations.CanalNotificacao;
import br.com.chiken_pix_back.chikenpix.enumerations.Perfil;
import br.com.chiken_pix_back.chikenpix.utils.GeradorConta;
import br.com.chiken_pix_back.chikenpix.exception.*;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;
import com.fasterxml.jackson.annotation.JsonManagedReference;


@Entity
@Table(name = "usuarios")
public class Usuario {
    @Id
    private @Getter String id;

    @Getter @Setter private String nome;
    @Getter @Setter private String email;
    private @Getter String cpf;
    @Getter @Setter private String senha;

    @OneToOne(mappedBy = "usuario", cascade = CascadeType.ALL)
    @JsonManagedReference
    private @Getter ContaBancaria conta;

    private @Getter String cnpj;
    @Getter @Setter String telefone;

    @Enumerated(EnumType.STRING)
    @Column(name = "canal_notificacao", nullable = false)
    @Getter @Setter private CanalNotificacao canalNotificacao = CanalNotificacao.NENHUM;

    @Enumerated(EnumType.STRING)
    @Column(name = "perfil", nullable = false, length = 20)
    @Getter @Setter private Perfil perfil = Perfil.CLIENTE;

    protected Usuario(){};

    public Usuario(String nome, String email, String cpf, String senha, String cnpj, String telefone){

        this.id = UUID.randomUUID().toString();
        this.nome = nome;
        this.email = email;
        this.cpf = cpf;
        this.senha = senha;
        this.conta = new ContaBancaria(GeradorConta.gerarNumeroConta());
        this.conta.setUsuario(this); // Faz a conta saber que a conta criada pertence a esse usuario.
        this.cnpj = cnpj;
        this.telefone = telefone;
        validarTelefone(telefone);
        validarCPF(cpf);
    }


    public static void validarSenha(String valor) {
        if (valor == null || valor.isBlank() || !valor.trim().matches("^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[@#$%^&+=!]).{8,}$")){
                throw new SenhaInvalidaException("Error: Senha Inválida, a senha deve conter pelomenos uma letra maiuscula e algum simbolo especial");
        }
        //Nesse metodo primeiro verifica se a senha não está nula ou se o espaço está vazio ou cheio de espaços em branco,
        //depois eu uso a trim() pra retirar qualquer espaço que o usuário digite "sem querer" e uso p matches() para estabelecer o padrão da ssenha a ser definida
        // que é ter pelo menos uma legtra maiuscula, uma minuscula, um numero e um caractere especial e deve ter no minimo 8 caractes.
    }
    public static void validarEmail(String email) {
        if(email == null || email.isBlank() || !email.trim().matches("^[A-Za-z0-9+_.-]+@(.+)$")) {
            throw new EmailInvalidoException("Error: Email Inválido");
        }
    }

    public static void validarNome(String nome) {
        if(nome == null || nome.isBlank() || !nome.trim().matches("^[A-Za-zÀ-ÖØ-öø-ÿ\\s]{3,100}$")) {
            throw new NomeInvalidoException("Error: Nome Inválido");
        }
    }

    public static void validarCPF(String cpf) {

        if(cpf != null && !cpf.isBlank()) {
            if(!cpf.trim().matches("^(\\d{11}|\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2})$")) {
                throw new CPFInvalidoException("Error: CPF Inválido");
            }
        }

    }



    public static void validarCNPJ(String cnpj) {
        if (cnpj != null && !cnpj.isBlank()) {
            if(!cnpj.trim().matches("^(\\d{14}|\\d{2}\\.\\d{3}\\.\\d{3}/\\d{4}-\\d{2})$")) {
                throw new CNPJInvalidoException("Error: CNPJ Inválido");
            }
        }
    }



    public static void validarTelefone(String telefone) {
        if (telefone == null || telefone.isBlank() ||
                !telefone.trim().matches("^(\\(\\d{2}\\)\\s?)?\\d{4,5}-\\d{4}$|^\\d{10,11}$")) {
            throw new TelefoneInvalidoException("Error: Telefone Inválido");
        }
    }

    public void atualizarNome(String novoNome) throws NomeInvalidoException{
        if(novoNome != null && !novoNome.isBlank()) {
            validarNome(novoNome);
            this.nome = novoNome;
        }


    }

    public void atualizarEmail(String novoEmail) throws EmailInvalidoException{
        if(novoEmail != null && !novoEmail.isBlank()) {
            validarEmail(novoEmail);
            this.email = novoEmail;
        }
    }

    public void atualizarSenha(String novaSenha) throws  SenhaInvalidaException{
        if(novaSenha != null && !novaSenha.isBlank()){
            validarSenha(novaSenha);
            this.senha = novaSenha;
        }
    }
}