package com.maman.repository;

import com.maman.entity.UserWatchlist;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserWatchlistRepository extends JpaRepository<UserWatchlist, Long> {

    @EntityGraph(attributePaths = {"title", "title.genres"})
    List<UserWatchlist> findByUserId(Long userId);

    @EntityGraph(attributePaths = {"title", "title.genres"})
    Optional<UserWatchlist> findByIdAndUserId(Long id, Long userId);
}