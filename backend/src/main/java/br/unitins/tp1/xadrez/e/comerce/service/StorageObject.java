package br.unitins.tp1.xadrez.e.comerce.service;

public record StorageObject(
        byte[] data,
        String contentType,
        String eTag) {
}
