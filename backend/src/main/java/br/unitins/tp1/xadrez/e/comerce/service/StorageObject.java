package br.unitins.tp1.xadrez.e.comerce.service;

public record StorageObject(
        byte[] data,
        String contentType,
        String eTag,
        String version) {

    public StorageObject(byte[] data, String contentType, String eTag) {
        this(data, contentType, eTag, null);
    }
}
