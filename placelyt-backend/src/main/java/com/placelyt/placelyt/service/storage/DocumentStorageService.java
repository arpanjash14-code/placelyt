package com.placelyt.placelyt.service.storage;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

/**
 * Pluggable object storage abstraction for student verification documents.
 * Defaults to local disk in dev and can be swapped to Cloudflare R2 / S3 / Cloudinary
 * without modifying business logic or storing BLOBs in MySQL.
 */
public interface DocumentStorageService {

    String store(Long userId, String documentTypeKey, MultipartFile file);

    Resource loadAsResource(String storageKey);

    void deleteIfExists(String storageKey);
}
