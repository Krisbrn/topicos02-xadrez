package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.TemaRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;

public interface TemaService {

    List<Tema> findAll(boolean incluirExcluidos);

    List<Tema> findVitrineAtivos();

    Tema findById(Long id);

    Tema findVitrineBySlug(String slug);

    Tema create(TemaRequestDTO dto);

    void update(Long id, TemaRequestDTO dto);

    void delete(Long id);

    Tema restaurar(Long id);

    Tema uploadImagem(Long id, FileUpload file);

    StorageObject downloadImagem(Long id);

    void deleteImagem(Long id);
}
