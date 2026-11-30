package br.unitins.tp1.xadrez.e.comerce.model;

import java.math.BigDecimal;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "kit_peca")
public class KitPeca extends DefaultEntity {
   @OneToMany(mappedBy = "kit", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ItemKit> itens;
   @Column(length = 120)
   private String nome;
   @Column(name = "custo_producao")
   private BigDecimal custoProducao;
   @ManyToOne
   @JoinColumn(name = "id_fabricante")
    private Fabricante fabricante;
   @ManyToOne
   @JoinColumn(name = "id_tema")
   private Tema tema;

   @Column(name = "image_key")
   private String imageKey;

   public List<ItemKit> getItens() {
    return itens;
   }

   public void setItens(List<ItemKit> itens) {
    this.itens = itens;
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

   public String getNome() {
    return nome;
   }

   public void setNome(String nome) {
    this.nome = nome;
   }

   public Tema getTema() {
    return tema;
   }

   public void setTema(Tema tema) {
    this.tema = tema;
   }

   public String getImageKey() {
    return imageKey;
   }

   public void setImageKey(String imageKey) {
    this.imageKey = imageKey;
   }
}
