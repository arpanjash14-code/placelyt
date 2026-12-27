package com.placelyt.placelyt.repository;

import com.placelyt.placelyt.entity.ProgressSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ProgressSnapshotRepository
        extends JpaRepository<ProgressSnapshot, Long> {

    List<ProgressSnapshot> findByUserIdOrderBySnapshotDateAsc(Long userId);

    Optional<ProgressSnapshot> findByUserIdAndSnapshotDate(
            Long userId,
            LocalDate snapshotDate
    );

    long countByUserId(Long userId);
}
