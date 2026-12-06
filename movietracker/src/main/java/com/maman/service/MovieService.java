package com.maman.service;

import com.maman.dto.MovieRequest;
import com.maman.dto.MovieResponse;
import com.maman.entity.Genre;
import com.maman.entity.Title;
import com.maman.entity.User;
import com.maman.entity.UserWatchlist;
import com.maman.entity.WatchStatus;
import com.maman.repository.GenreRepository;
import com.maman.repository.TitleRepository;
import com.maman.repository.UserRepository;
import com.maman.repository.UserWatchlistRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class MovieService {

    private final UserRepository userRepository;
    private final GenreRepository genreRepository;
    private final TitleRepository titleRepository;
    private final UserWatchlistRepository watchlistRepository;

    public MovieService(UserRepository userRepository,
                        GenreRepository genreRepository,
                        TitleRepository titleRepository,
                        UserWatchlistRepository watchlistRepository) {
        this.userRepository = userRepository;
        this.genreRepository = genreRepository;
        this.titleRepository = titleRepository;
        this.watchlistRepository = watchlistRepository;
    }

    @Transactional(readOnly = true)
    public List<MovieResponse> list(String username, String status,
                                    String genre, String q, String sort) {
        User user = getUser(username);

        String sortKey = blank(sort) ? "newest" : sort.toLowerCase();
        Comparator<UserWatchlist> comparator = switch (sortKey) {
            case "title" -> Comparator.comparing(
                    (UserWatchlist w) -> w.getTitle().getTitle().toLowerCase());
            case "year" -> Comparator.comparing(
                    (UserWatchlist w) -> w.getTitle().getReleaseYear()).reversed();
            case "rating" -> Comparator.comparing(
                    (UserWatchlist w) -> w.getRating() == null ? 0 : w.getRating()).reversed();
            default -> Comparator.comparing(UserWatchlist::getId).reversed();
        };

        return watchlistRepository.findByUserId(user.getId()).stream()
                .filter(w -> blank(status) || w.getStatus().name().equalsIgnoreCase(status))
                .filter(w -> blank(genre) || w.getTitle().getGenres().stream()
                        .anyMatch(g -> g.getName().equalsIgnoreCase(genre)))
                .filter(w -> blank(q) || w.getTitle().getTitle().toLowerCase()
                        .contains(q.toLowerCase()))
                .sorted(comparator)
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public MovieResponse get(String username, Long id) {
        return toResponse(findOwned(username, id));
    }

    @Transactional
    public MovieResponse create(String username, MovieRequest req) {
        User user = getUser(username);

        Title title = new Title();
        applyTitle(title, req);

        UserWatchlist w = new UserWatchlist();
        w.setUser(user);
        w.setTitle(title);
        applyWatchlist(w, req);

        return toResponse(watchlistRepository.save(w));
    }

    @Transactional
    public MovieResponse update(String username, Long id, MovieRequest req) {
        UserWatchlist w = findOwned(username, id);
        applyTitle(w.getTitle(), req);
        applyWatchlist(w, req);
        return toResponse(watchlistRepository.save(w));
    }

    @Transactional
    public void delete(String username, Long id) {
        UserWatchlist w = findOwned(username, id);
        Title title = w.getTitle();
        watchlistRepository.delete(w);
        titleRepository.delete(title);
    }

    // ---------- bantuan ----------

    private User getUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "User tidak ditemukan"));
    }

    private UserWatchlist findOwned(String username, Long id) {
        User user = getUser(username);
        return watchlistRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Film tidak ditemukan"));
    }

    private void applyTitle(Title title, MovieRequest req) {
        title.setTitle(req.title().trim());
        title.setReleaseYear(req.releaseYear());
        title.setAgeRating(req.ageRating().trim());
        if (req.posterUrl() != null && !req.posterUrl().isBlank()) {
            title.setPosterUrl(req.posterUrl().trim());
        }
        title.setGenres(resolveGenres(req.genres()));
    }

    private void applyWatchlist(UserWatchlist w, MovieRequest req) {
        w.setStatus(parseStatus(req.status()));
        w.setRating(req.rating());
        w.setNotes(req.notes());
        w.setFinishedDate(req.finishedDate());
    }

    private Set<Genre> resolveGenres(List<String> names) {
        if (names == null || names.isEmpty()) {
            return new HashSet<>();
        }
        List<Genre> found = genreRepository.findByNameIn(names);
        if (found.size() != new HashSet<>(names).size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ada genre yang tidak dikenal");
        }
        return new HashSet<>(found);
    }

    private WatchStatus parseStatus(String status) {
        if (blank(status)) {
            return WatchStatus.WATCHLIST;
        }
        return WatchStatus.valueOf(status.trim().toUpperCase());
    }

    private boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private MovieResponse toResponse(UserWatchlist w) {
        Title t = w.getTitle();
        List<String> genres = t.getGenres().stream()
                .map(Genre::getName)
                .sorted()
                .toList();

        return new MovieResponse(
                w.getId(),
                t.getId(),
                t.getTitle(),
                t.getReleaseYear(),
                t.getAgeRating(),
                t.getPosterUrl(),
                genres,
                w.getStatus().name().toLowerCase(),
                w.getRating(),
                w.getNotes(),
                w.getFinishedDate(),
                w.getCreatedAt()
        );
    }
}