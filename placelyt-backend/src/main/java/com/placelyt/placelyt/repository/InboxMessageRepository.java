package com.placelyt.placelyt.repository;

import com.placelyt.placelyt.entity.InboxMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InboxMessageRepository extends JpaRepository<InboxMessage, Long> {

    List<InboxMessage> findByUserIdOrderByCreatedAtDesc(Long userId);

    long countByUserIdAndReadFalse(Long userId);

    long countByUserId(Long userId);

    Optional<InboxMessage> findByIdAndUserId(Long id, Long userId);
}
