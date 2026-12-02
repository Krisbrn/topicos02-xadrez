package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.repository.CupomDescontoRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class CupomDescontoServiceImpl implements CupomDescontoService {

    @Inject
    CupomDescontoRepository repository;

    @Override
    public List<CupomDesconto> findAll() {
        return repository.findAllAcessiveis().list();
    }

    @Override
    public CupomDesconto findById(Long id) {
        CupomDesconto c = repository.findAcessivelById(id);
        if (c == null) throw new NotFoundException("Cupom não encontrado");
        return c;
    }

    @Override
    public CupomDesconto findByCodigo(String codigo) {
        CupomDesconto c = repository.findAcessivelByCodigo(codigo);
        if (c == null) throw new NotFoundException("Cupom não encontrado");
        return c;
    }

    @Override
    @Transactional
    public CupomDesconto create(CupomDesconto cupom) {
        repository.persist(cupom);
        return cupom;
    }

    @Override
    @Transactional
    public void update(Long id, CupomDesconto cupom) {
        CupomDesconto entidade = repository.findAcessivelById(id);
        if (entidade == null) throw new NotFoundException("Cupom não encontrado");

        entidade.setCodigo(cupom.getCodigo());
        entidade.setTipo(cupom.getTipo());
        entidade.setDataValidade(cupom.getDataValidade());
        entidade.setAtivo(cupom.isAtivo());
        entidade.setUsoMaximo(cupom.getUsoMaximo());
        entidade.setPorUsuario(cupom.isPorUsuario());
        entidade.setValor(cupom.getValor());
    }

    @Override
    @Transactional
    public void delete(Long id) {
        CupomDesconto entidade = repository.findAcessivelById(id);
        if (entidade == null) throw new NotFoundException("Cupom não encontrado");
        entidade.softDelete();
    }
}
