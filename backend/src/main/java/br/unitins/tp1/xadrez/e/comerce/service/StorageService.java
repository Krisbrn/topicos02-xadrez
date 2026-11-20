package br.unitins.tp1.xadrez.e.comerce.service;

import org.jboss.resteasy.reactive.multipart.FileUpload;

public interface StorageService {

    String upload(String resourcePrefix, Long entityId, FileUpload file);

    StorageObject download(String objectKey);

    void delete(String objectKey);
}
