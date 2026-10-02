package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.ClienteRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.ClienteMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Cliente;
import br.unitins.tp1.xadrez.e.comerce.model.Endereco;
import br.unitins.tp1.xadrez.e.comerce.repository.ClienteRepository;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class ClienteServiceImpl implements ClienteService {

    @Inject
    ClienteRepository repository;

    @Override
    public List<Cliente> findAll() {
        return repository.listAll(Sort.by("id"));
    }

    @Override
    public Cliente findById(Long id) {
        Cliente cliente = repository.findById(id);
        if (cliente == null) {
            throw new NotFoundException("Cliente não encontrado");
        }
        return cliente;
    }

    @Override
    @Transactional
    public Cliente create(ClienteRequestDTO dto) {
        if (repository.findByCpf(dto.cpf()) != null) {
            throw new BadRequestException("CPF já cadastrado");
        }

        Cliente cliente = ClienteMapper.toEntity(dto);
        repository.persist(cliente);
        return cliente;
    }

    @Override
    @Transactional
    public void update(Long id, ClienteRequestDTO dto) {
        Cliente cliente = repository.findById(id);
        if (cliente == null) {
            throw new NotFoundException("Cliente não encontrado");
        }

        Cliente clienteExistente = repository.findByCpf(dto.cpf());
        if (clienteExistente != null && !clienteExistente.getId().equals(id)) {
            throw new BadRequestException("CPF já cadastrado para outro cliente");
        }

        cliente.setNome(dto.nome());
        cliente.setCpf(dto.cpf());
        cliente.setEmail(dto.email());
        cliente.setTelefone(dto.telefone());

        if (dto.endereco() != null) {
            Endereco endereco = cliente.getEndereco();
            if (endereco == null) {
                endereco = new Endereco();
                cliente.setEndereco(endereco);
            }
            endereco.setRua(dto.endereco().rua());
            endereco.setNumero(dto.endereco().numero());
            endereco.setComplemento(dto.endereco().complemento());
            endereco.setCep(dto.endereco().cep());
            endereco.setCidade(dto.endereco().cidade());
            endereco.setEstado(dto.endereco().estado());
            endereco.setBairro(dto.endereco().bairro());
        }
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Cliente cliente = repository.findById(id);
        if (cliente == null) {
            throw new NotFoundException("Cliente não encontrado");
        }
        repository.delete(cliente);
    }
}
