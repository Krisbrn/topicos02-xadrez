package br.unitins.tp1.xadrez.e.comerce.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;

@MappedSuperclass
public class DefaultEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "data_cadastro")
    private LocalDateTime dataCadastro;

    @Column(name = "data_atualizacao")
    private LocalDateTime dataAtualizacao;

    @Column(name = "acessivel_frontend", nullable = false, columnDefinition = "boolean default true")
    private boolean acessivelFrontend = true;

    @Column(name = "data_exclusao")
    private LocalDateTime dataExclusao;

    @PrePersist
    private void preencherDataCadastro() {
        setDataCadastro(LocalDateTime.now());
        setDataAtualizacao(LocalDateTime.now());
    }

    @PreUpdate
    private void atualizarDataAtualizacao() {
        setDataAtualizacao(LocalDateTime.now());
    }

    public void softDelete() {
        this.acessivelFrontend = false;
        this.dataExclusao = LocalDateTime.now();
    }

    public void restaurar() {
        this.acessivelFrontend = true;
        this.dataExclusao = null;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public LocalDateTime getDataCadastro() {
        return dataCadastro;
    }

    public void setDataCadastro(LocalDateTime dataCadastro) {
        this.dataCadastro = dataCadastro;
    }

    public LocalDateTime getDataAtualizacao() {
        return dataAtualizacao;
    }

    public void setDataAtualizacao(LocalDateTime dataAtualizacao) {
        this.dataAtualizacao = dataAtualizacao;
    }

    public boolean isAcessivelFrontend() {
        return acessivelFrontend;
    }

    public void setAcessivelFrontend(boolean acessivelFrontend) {
        this.acessivelFrontend = acessivelFrontend;
    }

    public LocalDateTime getDataExclusao() {
        return dataExclusao;
    }

    public void setDataExclusao(LocalDateTime dataExclusao) {
        this.dataExclusao = dataExclusao;
    }
}
