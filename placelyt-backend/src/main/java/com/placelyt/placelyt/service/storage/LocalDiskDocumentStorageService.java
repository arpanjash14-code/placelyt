package com.placelyt.placelyt.service.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class LocalDiskDocumentStorageService implements DocumentStorageService {

    private final Path rootLocation;

    public LocalDiskDocumentStorageService(
            @Value("${app.storage.documents-dir:./uploads/documents}") String documentsDir) {
        this.rootLocation = Paths.get(documentsDir).toAbsolutePath().normalize();
    }

    @Override
    public String store(Long userId, String documentTypeKey, MultipartFile file) {
        try {
            Path userDir = rootLocation.resolve("user-" + userId).normalize();
            if (!userDir.startsWith(rootLocation)) {
                throw new IllegalArgumentException("Invalid storage path");
            }
            Files.createDirectories(userDir);

            String extension = extractSafeExtension(file.getOriginalFilename(), file.getContentType());
            String storedFilename = documentTypeKey.toLowerCase() + "-" + UUID.randomUUID() + extension;
            Path targetFile = userDir.resolve(storedFilename).normalize();

            if (!targetFile.startsWith(userDir)) {
                throw new IllegalArgumentException("Invalid destination filename");
            }

            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, targetFile, StandardCopyOption.REPLACE_EXISTING);
            }

            return "user-" + userId + "/" + storedFilename;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store document file", ex);
        }
    }

    @Override
    public Resource loadAsResource(String storageKey) {
        if (storageKey == null || storageKey.isBlank() || storageKey.startsWith("demo://")) {
            throw new IllegalArgumentException("Document file is not downloadable");
        }
        try {
            Path filePath = rootLocation.resolve(storageKey).normalize();
            if (!filePath.startsWith(rootLocation)) {
                throw new IllegalArgumentException("Invalid document storage key");
            }
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new IllegalArgumentException("Stored document file not found");
            }
            return resource;
        } catch (MalformedURLException ex) {
            throw new IllegalArgumentException("Invalid document storage path", ex);
        }
    }

    @Override
    public void deleteIfExists(String storageKey) {
        if (storageKey == null || storageKey.isBlank() || storageKey.startsWith("demo://")) {
            return;
        }
        try {
            Path filePath = rootLocation.resolve(storageKey).normalize();
            if (filePath.startsWith(rootLocation)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException ignored) {
            // Best-effort cleanup when replacing an older upload.
        }
    }

    private String extractSafeExtension(String originalFilename, String contentType) {
        if (originalFilename != null) {
            int dotIndex = originalFilename.lastIndexOf('.');
            if (dotIndex >= 0 && dotIndex < originalFilename.length() - 1) {
                String raw = originalFilename.substring(dotIndex).toLowerCase();
                if (raw.matches("\\.[a-z0-9]{1,6}")) {
                    return raw;
                }
            }
        }
        if ("application/pdf".equalsIgnoreCase(contentType)) {
            return ".pdf";
        }
        if ("image/png".equalsIgnoreCase(contentType)) {
            return ".png";
        }
        if ("image/webp".equalsIgnoreCase(contentType)) {
            return ".webp";
        }
        return ".jpg";
    }
}
