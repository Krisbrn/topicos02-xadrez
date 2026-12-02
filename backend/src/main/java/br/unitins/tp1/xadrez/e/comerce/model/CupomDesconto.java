package br.unitins.tp1.xadrez.e.comerce.model;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

import br.unitins.tp1.xadrez.e.comerce.DTO.CupomDescontoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import jakarta.persistence.Column;
import jakarta.persistence.Enumerated;
import jakarta.persistence.EnumType;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;

@Entity
@Table(name = "cupom_desconto", uniqueConstraints = {
    @UniqueConstraint(name = "uk_cupom_codigo", columnNames = "codigo")
})
public class CupomDesconto extends DefaultEntity {

    @Version
    @Column(nullable = false, columnDefinition = "bigint default 0")
    private Long version = 0L;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", length = 40, nullable = false)
    private TipoCupomDesconto tipo;

    @Column(name = "codigo", length = 100)
    private String codigo;

    @Column(name = "data_validade")
    private LocalDate dataValidade;

    @Column(name = "ativo")
    private boolean ativo;

    @Column(name = "uso_maximo")
    private Integer usoMaximo;

    @Column(name = "usos_realizados")
    private Integer usosRealizados;

    @Column(name = "por_usuario")
    private boolean porUsuario;

    @Column(name = "valor")
    private BigDecimal valor;

    public TipoCupomDesconto getTipo() {
        return tipo;
    }

    public void setTipo(TipoCupomDesconto tipo) {
        this.tipo = tipo;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public LocalDate getDataValidade() {
        return dataValidade;
    }

    public void setDataValidade(LocalDate dataValidade) {
        this.dataValidade = dataValidade;
    }

    public boolean isAtivo() {
        return ativo;
    }

    public void setAtivo(boolean ativo) {
        this.ativo = ativo;
    }

    public Integer getUsoMaximo() {
        return usoMaximo;
    }

    public void setUsoMaximo(Integer usoMaximo) {
        this.usoMaximo = usoMaximo;
    }

    public Integer getUsosRealizados() {
        return usosRealizados;
    }

    public void setUsosRealizados(Integer usosRealizados) {
        this.usosRealizados = usosRealizados;
    }

    public boolean isPorUsuario() {
        return porUsuario;
    }

    public void setPorUsuario(boolean porUsuario) {
        this.porUsuario = porUsuario;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = MoneyUtil.scale(valor);
    }

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }

    public BigDecimal calcularDesconto(BigDecimal subtotal) {
        if (subtotal == null || tipo == null) {
            return MoneyUtil.scale(BigDecimal.ZERO);
        }

        BigDecimal valorBase = MoneyUtil.scale(valor != null ? valor : BigDecimal.ZERO);

        return switch (tipo) {
            case FIXO -> MoneyUtil.scale(valorBase.min(subtotal));
            case PERCENTUAL -> MoneyUtil.scale(subtotal.multiply(valorBase).divide(BigDecimal.valueOf(100), 10, RoundingMode.HALF_UP).min(subtotal));
            case FRETEGRATIS -> MoneyUtil.scale(BigDecimal.ZERO);
        };
    }

    public CupomDescontoResponseDTO toDTO() {
        return new CupomDescontoResponseDTO(
                this.getId(),
                this.getCodigo(),
                this.getTipo(),
                this.getDataValidade(),
                this.isAtivo(),
                this.getUsoMaximo(),
                this.getUsosRealizados(),
                this.isPorUsuario(),
                this.getValor(),
                this.getDataCadastro());
    }
}
