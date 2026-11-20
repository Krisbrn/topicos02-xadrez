package br.unitins.tp1.xadrez.e.comerce.service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;
import org.jboss.resteasy.reactive.multipart.FileUpload;

import io.quarkus.runtime.Startup;
import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.BucketAlreadyExistsException;
import software.amazon.awssdk.services.s3.model.BucketAlreadyOwnedByYouException;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.HeadBucketRequest;
import software.amazon.awssdk.services.s3.model.NoSuchBucketException;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;

@ApplicationScoped
@Startup
public class StorageServiceImpl implements StorageService {

    private static final Logger LOG = Logger.getLogger(StorageServiceImpl.class);

    public static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024; // 5 MB

    private static final Map<String, String> ALLOWED_MIME_EXTENSIONS = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp");

    @Inject
    S3Client s3Client;

    @ConfigProperty(name = "app.s3.bucket-name")
    String bucketName;

    @ConfigProperty(name = "app.s3.auto-create-bucket", defaultValue = "true")
    boolean autoCreateBucket;

    @PostConstruct
    void initBucket() {
        if (!autoCreateBucket) {
            return;
        }
        ensureBucketExists();
    }

    void ensureBucketExists() {
        try {
            s3Client.headBucket(HeadBucketRequest.builder().bucket(bucketName).build());
            LOG.infof("Bucket S3 '%s' já existe.", bucketName);
        } catch (NoSuchBucketException e) {
            createBucket();
        } catch (S3Exception e) {
            if (e.statusCode() == 404) {
                createBucket();
            } else {
                throw e;
            }
        }
    }

    private void createBucket() {
        try {
            s3Client.createBucket(CreateBucketRequest.builder().bucket(bucketName).build());
            LOG.infof("Bucket S3 '%s' criado automaticamente.", bucketName);
        } catch (BucketAlreadyExistsException | BucketAlreadyOwnedByYouException ignored) {
            LOG.infof("Bucket S3 '%s' já estava criado.", bucketName);
        }
    }

    @Override
    public String upload(String resourcePrefix, Long entityId, FileUpload file) {
        if (file == null || file.uploadedFile() == null) {
            throw new BadRequestException("Arquivo de imagem é obrigatório.");
        }

        Path uploadedPath = file.uploadedFile();
        if (!Files.exists(uploadedPath)) {
            throw new BadRequestException("Arquivo de imagem inválido ou não encontrado.");
        }

        long size = file.size();
        if (size <= 0) {
            throw new BadRequestException("Arquivo de imagem não pode estar vazio.");
        }
        if (size > MAX_FILE_SIZE_BYTES) {
            throw new BadRequestException("O arquivo excede o tamanho máximo permitido de 5 MB.");
        }

        String normalizedMime = normalizeMimeType(file.contentType());
        String extension = ALLOWED_MIME_EXTENSIONS.get(normalizedMime);
        if (extension == null) {
            throw new BadRequestException("Tipo de arquivo não suportado. Utilize image/jpeg, image/png ou image/webp.");
        }

        String objectKey = String.format("products/%s/%d/%s.%s",
                resourcePrefix,
                entityId,
                UUID.randomUUID(),
                extension);

        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(objectKey)
                .contentType(normalizedMime)
                .build();

        s3Client.putObject(request, RequestBody.fromFile(uploadedPath));
        return objectKey;
    }

    @Override
    public StorageObject download(String objectKey) {
        if (objectKey == null || objectKey.isBlank()) {
            throw new NotFoundException("Imagem não encontrada.");
        }

        try {
            GetObjectRequest request = GetObjectRequest.builder()
                    .bucket(bucketName)
                    .key(objectKey)
                    .build();
            ResponseBytes<GetObjectResponse> responseBytes = s3Client.getObjectAsBytes(request);
            GetObjectResponse metadata = responseBytes.response();

            String contentType = metadata.contentType();
            if (contentType == null || contentType.isBlank()) {
                contentType = inferContentType(objectKey);
            }

            String rawETag = metadata.eTag();
            String cleanETag = (rawETag != null && !rawETag.isBlank())
                    ? rawETag.replace("\"", "")
                    : Integer.toHexString(objectKey.hashCode());

            return new StorageObject(responseBytes.asByteArray(), contentType, cleanETag);
        } catch (NoSuchKeyException e) {
            throw new NotFoundException("Imagem não encontrada no armazenamento.");
        } catch (S3Exception e) {
            if (e.statusCode() == 404) {
                throw new NotFoundException("Imagem não encontrada no armazenamento.");
            }
            throw e;
        }
    }

    @Override
    public void delete(String objectKey) {
        if (objectKey == null || objectKey.isBlank()) {
            return;
        }

        try {
            s3Client.deleteObject(DeleteObjectRequest.builder()
                    .bucket(bucketName)
                    .key(objectKey)
                    .build());
        } catch (NoSuchKeyException ignored) {
            // Objeto já removido
        } catch (S3Exception e) {
            if (e.statusCode() != 404) {
                LOG.warnf(e, "Falha ao remover objeto '%s' do bucket '%s'.", objectKey, bucketName);
            }
        }
    }

    private String normalizeMimeType(String contentType) {
        if (contentType == null) {
            return "";
        }
        int semicolon = contentType.indexOf(';');
        String base = semicolon >= 0 ? contentType.substring(0, semicolon) : contentType;
        return base.trim().toLowerCase(Locale.ROOT);
    }

    private String inferContentType(String objectKey) {
        String lower = objectKey.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            return "image/jpeg";
        }
        if (lower.endsWith(".png")) {
            return "image/png";
        }
        if (lower.endsWith(".webp")) {
            return "image/webp";
        }
        return "application/octet-stream";
    }
}
