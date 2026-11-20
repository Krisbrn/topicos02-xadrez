package br.unitins.tp1.xadrez.e.comerce.model;

import java.math.BigDecimal;
import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

@Entity
public class Tabuleiro extends DefaultEntity {
    
    private String tamanho;
    @Column(name = "custo_producao")
    private BigDecimal custoProducao;
    
    @ManyToOne
    @JoinColumn(name = "id_material")
    private Material material;
    
    @ManyToOne
    @JoinColumn(name = "id_fabricante")
    private Fabricante fabricante;

    @Column(name = "image_key")
    private String imageKey;

    public String getTamanho() {
        return tamanho;
    }

    public void setTamanho(String tamanho) {
        this.tamanho = tamanho;
    }

    public Material getMaterial() {
        return material;
    }

    public void setMaterial(Material material) {
        this.material = material;
    }

    public Fabricante getFabricante() {
        return fabricante;
    }

    public void setFabricante(Fabricante fabricante) {
        this.fabricante = fabricante;
    }

    public BigDecimal getCustoProducao() {
        return custoProducao;
    }

    public void setCustoProducao(BigDecimal custoProducao) {
        this.custoProducao = MoneyUtil.scale(custoProducao);
    }

    public String getImageKey() {
        return imageKey;
    }

    public void setImageKey(String imageKey) {
        this.imageKey = imageKey;
    }
}
