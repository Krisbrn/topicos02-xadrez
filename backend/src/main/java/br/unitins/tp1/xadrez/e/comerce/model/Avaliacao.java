package br.unitins.tp1.xadrez.e.comerce.model;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
        name = "avaliacoes",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_avaliacao_usuario_jogo", columnNames = { "usuario_id", "jogo_id" })
        },
        indexes = {
                @Index(name = "idx_avaliacao_jogo_ativa_data", columnList = "jogo_id, acessivel_frontend, data_cadastro"),
                @Index(name = "idx_avaliacao_jogo_nota", columnList = "jogo_id, nota"),
                @Index(name = "idx_avaliacao_usuario", columnList = "usuario_id"),
                @Index(name = "idx_avaliacao_pedido", columnList = "pedido_id")
        })
public class Avaliacao extends DefaultEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "jogo_id", nullable = false, foreignKey = @ForeignKey(name = "fk_avaliacao_jogo"))
    private JogoXadrez jogo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false, foreignKey = @ForeignKey(name = "fk_avaliacao_usuario"))
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pedido_id", nullable = false, foreignKey = @ForeignKey(name = "fk_avaliacao_pedido"))
    private Pedido pedido;

    @Column(nullable = false)
    private Integer nota;

    @Column(length = 120)
    private String titulo;

    @Column(length = 2000)
    private String comentario;

    @Column(name = "compra_verificada", nullable = false, columnDefinition = "boolean default true")
    private boolean compraVerificada = true;

    @OneToMany(mappedBy = "avaliacao", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordem ASC, id ASC")
    private List<AvaliacaoImagem> imagens = new ArrayList<>();

    public JogoXadrez getJogo() {
        return jogo;
    }

    public void setJogo(JogoXadrez jogo) {
        this.jogo = jogo;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public Pedido getPedido() {
        return pedido;
    }

    public void setPedido(Pedido pedido) {
        this.pedido = pedido;
    }

    public Integer getNota() {
        return nota;
    }

    public void setNota(Integer nota) {
        this.nota = nota;
    }

    public String getTitulo() {
        return titulo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public String getComentario() {
        return comentario;
    }

    public void setComentario(String comentario) {
        this.comentario = comentario;
    }

    public boolean isCompraVerificada() {
        return compraVerificada;
    }

    public void setCompraVerificada(boolean compraVerificada) {
        this.compraVerificada = compraVerificada;
    }

    public List<AvaliacaoImagem> getImagens() {
        return imagens;
    }

    public void setImagens(List<AvaliacaoImagem> imagens) {
        this.imagens = imagens;
    }
}
