package br.unitins.tp1.xadrez.e.comerce.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

public final class ImageUrlUtil {

    private static final int VERSION_HEX_BYTES = 6; // 12 caracteres hex

    private ImageUrlUtil() {
    }

    /**
     * Deriva um token curto e determinístico (12 chars hex do SHA-256) a partir da chave S3,
     * usado como parâmetro ?v= para permitir cache HTTP imutável com invalidação automática a cada upload.
     */
    public static String versionOf(String imageKey) {
        if (imageKey == null || imageKey.isBlank()) {
            return null;
        }
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(imageKey.trim().getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(VERSION_HEX_BYTES * 2);
            for (int i = 0; i < VERSION_HEX_BYTES; i++) {
                hex.append(String.format("%02x", hash[i]));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Algoritmo SHA-256 indisponível na JVM", e);
        }
    }

    public static String versionedUrl(String basePath, String imageKey) {
        if (basePath == null || basePath.isBlank()) {
            return null;
        }
        String version = versionOf(imageKey);
        if (version == null) {
            return null;
        }
        return basePath + "?v=" + version;
    }
}
