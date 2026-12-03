package br.unitins.tp1.xadrez.e.comerce.service;

import org.jboss.resteasy.reactive.multipart.FileUpload;

public interface StorageService {

    String upload(String resourcePrefix, Long entityId, FileUpload file);

    String validateReviewImage(FileUpload file);

    String uploadReviewImage(Long avaliacaoId, FileUpload file);

    StorageObject download(String objectKey);

    void delete(String objectKey);
}
