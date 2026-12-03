package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.jboss.resteasy.reactive.multipart.FileUpload;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;

import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.HeadBucketRequest;
import software.amazon.awssdk.services.s3.model.HeadBucketResponse;
import software.amazon.awssdk.services.s3.model.NoSuchBucketException;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectResponse;

class StorageServiceImplTest {

    private S3Client s3Client;
    private StorageServiceImpl service;

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() {
        s3Client = mock(S3Client.class);
        service = new StorageServiceImpl();
        service.s3Client = s3Client;
        service.bucketName = "chess-products";
        service.autoCreateBucket = true;
    }

    @Test
    void shouldNotCreateBucketWhenItAlreadyExists() {
        when(s3Client.headBucket(any(HeadBucketRequest.class)))
                .thenReturn(HeadBucketResponse.builder().build());

        service.ensureBucketExists();

        verify(s3Client).headBucket(any(HeadBucketRequest.class));
        verify(s3Client, never()).createBucket(any(CreateBucketRequest.class));
    }

    @Test
    void shouldCreateBucketWhenMissing() {
        when(s3Client.headBucket(any(HeadBucketRequest.class)))
                .thenThrow(NoSuchBucketException.builder().message("not found").build());

        service.ensureBucketExists();

        ArgumentCaptor<CreateBucketRequest> captor = ArgumentCaptor.forClass(CreateBucketRequest.class);
        verify(s3Client).createBucket(captor.capture());
        assertEquals("chess-products", captor.getValue().bucket());
    }

    @Test
    void shouldUploadValidWebpImageAndReturnObjectKey() throws IOException {
        Path filePath = tempDir.resolve("produto.webp");
        Files.write(filePath, new byte[] { 1, 2, 3, 4 });

        FileUpload fileUpload = mock(FileUpload.class);
        when(fileUpload.uploadedFile()).thenReturn(filePath);
        when(fileUpload.size()).thenReturn(4L);
        when(fileUpload.contentType()).thenReturn("image/webp");
        when(s3Client.putObject(any(PutObjectRequest.class), any(RequestBody.class)))
                .thenReturn(PutObjectResponse.builder().build());

        String key = service.upload("jogo-xadrez", 12L, fileUpload);

        assertTrue(key.startsWith("products/jogo-xadrez/12/"));
        assertTrue(key.endsWith(".webp"));

        ArgumentCaptor<PutObjectRequest> captor = ArgumentCaptor.forClass(PutObjectRequest.class);
        verify(s3Client).putObject(captor.capture(), any(RequestBody.class));
        assertEquals("chess-products", captor.getValue().bucket());
        assertEquals(key, captor.getValue().key());
        assertEquals("image/webp", captor.getValue().contentType());
    }

    @Test
    void shouldRejectNullFile() {
        assertThrows(BadRequestException.class, () -> service.upload("jogo-xadrez", 1L, null));
    }

    @Test
    void shouldRejectEmptyFile() throws IOException {
        Path filePath = tempDir.resolve("empty.png");
        Files.write(filePath, new byte[0]);

        FileUpload fileUpload = mock(FileUpload.class);
        when(fileUpload.uploadedFile()).thenReturn(filePath);
        when(fileUpload.size()).thenReturn(0L);
        when(fileUpload.contentType()).thenReturn("image/png");

        assertThrows(BadRequestException.class, () -> service.upload("jogo-xadrez", 1L, fileUpload));
    }

    @Test
    void shouldRejectFileLargerThanFiveMegabytes() throws IOException {
        Path filePath = tempDir.resolve("large.jpg");
        Files.write(filePath, new byte[] { 1 });

        FileUpload fileUpload = mock(FileUpload.class);
        when(fileUpload.uploadedFile()).thenReturn(filePath);
        when(fileUpload.size()).thenReturn(StorageServiceImpl.MAX_FILE_SIZE_BYTES + 1);
        when(fileUpload.contentType()).thenReturn("image/jpeg");

        assertThrows(BadRequestException.class, () -> service.upload("jogo-xadrez", 1L, fileUpload));
    }

    @Test
    void shouldRejectUnsupportedMimeType() throws IOException {
        Path filePath = tempDir.resolve("doc.pdf");
        Files.write(filePath, new byte[] { 1, 2, 3 });

        FileUpload fileUpload = mock(FileUpload.class);
        when(fileUpload.uploadedFile()).thenReturn(filePath);
        when(fileUpload.size()).thenReturn(3L);
        when(fileUpload.contentType()).thenReturn("application/pdf");

        assertThrows(BadRequestException.class, () -> service.upload("jogo-xadrez", 1L, fileUpload));
    }

    @Test
    void shouldDownloadExistingObject() {
        byte[] bytes = new byte[] { 10, 20, 30 };
        GetObjectResponse response = GetObjectResponse.builder()
                .contentType("image/png")
                .eTag("\"abc123\"")
                .build();
        when(s3Client.getObjectAsBytes(any(GetObjectRequest.class)))
                .thenReturn(ResponseBytes.fromByteArray(response, bytes));

        StorageObject result = service.download("products/jogo-xadrez/1/test.png");

        assertArrayEquals(bytes, result.data());
        assertEquals("image/png", result.contentType());
        assertEquals("abc123", result.eTag());
    }

    @Test
    void shouldThrowNotFoundWhenObjectKeyDoesNotExist() {
        when(s3Client.getObjectAsBytes(any(GetObjectRequest.class)))
                .thenThrow(NoSuchKeyException.builder().message("missing").build());

        assertThrows(NotFoundException.class, () -> service.download("products/jogo-xadrez/1/missing.png"));
    }

    @Test
    void shouldDeleteObjectWhenKeyProvided() {
        service.delete("products/jogo-xadrez/1/old.jpg");

        ArgumentCaptor<DeleteObjectRequest> captor = ArgumentCaptor.forClass(DeleteObjectRequest.class);
        verify(s3Client).deleteObject(captor.capture());
        assertEquals("chess-products", captor.getValue().bucket());
        assertEquals("products/jogo-xadrez/1/old.jpg", captor.getValue().key());
    }

    @Test
    void shouldIgnoreDeleteWhenKeyIsBlank() {
        service.delete(null);
        service.delete("   ");

        verify(s3Client, never()).deleteObject(any(DeleteObjectRequest.class));
    }

    @Test
    void shouldUploadReviewImageWithValidPngMagicBytes() throws IOException {
        Path filePath = tempDir.resolve("review.png");
        byte[] pngHeader = new byte[] { (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D };
        Files.write(filePath, pngHeader);

        FileUpload fileUpload = mock(FileUpload.class);
        when(fileUpload.uploadedFile()).thenReturn(filePath);
        when(fileUpload.size()).thenReturn((long) pngHeader.length);
        when(fileUpload.contentType()).thenReturn("image/png");
        when(s3Client.putObject(any(PutObjectRequest.class), any(RequestBody.class)))
                .thenReturn(PutObjectResponse.builder().build());

        String key = service.uploadReviewImage(42L, fileUpload);

        assertTrue(key.startsWith("reviews/avaliacoes/42/"));
        assertTrue(key.endsWith(".png"));
    }

    @Test
    void shouldRejectReviewImageWithSpoofedMagicBytes() throws IOException {
        Path filePath = tempDir.resolve("fake.jpg");
        Files.writeString(filePath, "<html>not a jpeg</html>");

        FileUpload fileUpload = mock(FileUpload.class);
        when(fileUpload.uploadedFile()).thenReturn(filePath);
        when(fileUpload.size()).thenReturn(23L);
        when(fileUpload.contentType()).thenReturn("image/jpeg");

        assertThrows(BadRequestException.class, () -> service.uploadReviewImage(42L, fileUpload));
        verify(s3Client, never()).putObject(any(PutObjectRequest.class), any(RequestBody.class));
    }
}
