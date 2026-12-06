package com.maman.controller;

import com.maman.dto.MovieRequest;
import com.maman.dto.MovieResponse;
import com.maman.service.MovieService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/movies")
public class MovieController {

    private final MovieService movieService;

    public MovieController(MovieService movieService) {
        this.movieService = movieService;
    }

    @GetMapping
    public List<MovieResponse> list(
            Authentication auth,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sort) {
        return movieService.list(auth.getName(), status, genre, q, sort);
    }

    @GetMapping("/{id}")
    public MovieResponse detail(Authentication auth, @PathVariable Long id) {
        return movieService.get(auth.getName(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MovieResponse create(Authentication auth,
                                @Valid @RequestBody MovieRequest req) {
        return movieService.create(auth.getName(), req);
    }

    @PutMapping("/{id}")
    public MovieResponse update(Authentication auth, @PathVariable Long id,
                                @Valid @RequestBody MovieRequest req) {
        return movieService.update(auth.getName(), id, req);
    }

    @DeleteMapping("/{id}")
    public Map<String, String> delete(Authentication auth, @PathVariable Long id) {
        movieService.delete(auth.getName(), id);
        return Map.of("message", "Film berhasil dihapus");
    }
}